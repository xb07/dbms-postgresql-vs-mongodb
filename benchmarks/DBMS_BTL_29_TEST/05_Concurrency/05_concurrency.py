#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""CC01/CC02/CC03: Kiểm thử nhiều khách mua 10 đơn vị sản phẩm ID=1.

Bảo toàn schema/dataset gốc và chỉ sửa các ID thử nghiệm 900000001..900000050.
Chạy trên database dbms_sales_btl RIÊNG; MongoDB yêu cầu replica set/sharded cluster.

  pip install "psycopg[binary]" pymongo
  python tests/05_concurrency.py --db postgres --tier 1000 --suite --repeats 5
  python tests/05_concurrency.py --db mongo --tier 1000 --suite --repeats 5
  python tests/05_concurrency.py --db postgres --threads 20 --repeats 5
  python tests/05_concurrency.py --db mongo --threads 20 --repeats 5 --mongo-uri "mongodb://localhost:27017/?replicaSet=rs0"

Mỗi run: kiểm tra DB, reset, khởi động đồng loạt N luồng, mỗi luồng tạo transaction
trừ tồn kho bằng điều kiện stock_qty >=1 và tạo order + order_item; kiểm tra
bất biến rồi ghi CSV, JSON. Chuẩn bị kết nối trước khi bắt đầu đồng hồ đo.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import csv
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
import json
import os
import platform
from pathlib import Path
from queue import Queue
import random
import statistics
import sys
import threading
import time
from typing import Any

PRODUCT_ID = 1
CUSTOMER_ID = 1
INITIAL_STOCK = 10
UNIT_PRICE = 100_000
TEST_SKU = "SKU000001"
ID_BASE = 900_000_000
ID_MAX = ID_BASE + 50
DB_NAME = "dbms_sales_btl"
CASES = {5: "CC01", 20: "CC02", 50: "CC03"}
FIELDS = [
    "run_id", "timestamp_utc", "dbms", "tier", "test_case", "repeat", "threads",
    "initial_stock", "success", "out_of_stock", "conflict_errors", "db_errors",
    "retry_count", "elapsed_ms", "final_stock", "created_orders", "created_items",
    "expected_success", "expected_out_of_stock", "invariant_ok", "pass", "error_details"
]


@dataclass
class Outcome:
    state: str  # success | out_of_stock | conflict_error | db_error
    order_id: int
    retries: int = 0
    detail: str = ""


def utcnow() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def require(cond: bool, message: str):
    if not cond:
        raise RuntimeError(message)


def validate_snapshot(threads: int, outcomes: list[Outcome], snapshot: dict) -> dict:
    """Pure function: kiểm tra chính xác cả stock, orders, order_items, tiền/khóa."""
    success_ids = {o.order_id for o in outcomes if o.state == "success"}
    orders = snapshot["orders"]
    items = snapshot["items"]
    order_ids = {doc["id"] for doc in orders}
    item_ids = {doc["id"] for doc in items}
    success = sum(o.state == "success" for o in outcomes)
    out_of_stock = sum(o.state == "out_of_stock" for o in outcomes)
    conflict_errors = sum(o.state == "conflict_error" for o in outcomes)
    db_errors = sum(o.state == "db_error" for o in outcomes)
    issues = []
    if len(outcomes) != threads:
        issues.append("Số phản hồi khác số requests")
    if len(order_ids) != len(orders) or len(item_ids) != len(items):
        issues.append("ID trùng trong dữ liệu đã ghi")
    if order_ids != success_ids or item_ids != success_ids:
        issues.append("ID orders/order_items không đúng với giao dịch commit")
    if snapshot["final_stock"] != INITIAL_STOCK - success:
        issues.append("Tồn kho cuối không bằng tồn ban đầu trừ số giao dịch thành công")
    if snapshot["final_stock"] < 0:
        issues.append("Bán vượt tồn kho")
    for order in orders:
        if (order["customer_id"], order["status"], order["total_vnd"]) != (CUSTOMER_ID, "COMPLETED", UNIT_PRICE):
            issues.append(f"Orders {order['id']} không khớp dữ liệu nghiệp vụ")
    for item in items:
        if (item["order_id"], item["product_id"], item["quantity"],
            item["unit_price_vnd"], item["line_total_vnd"]) != (item["id"], PRODUCT_ID, 1, UNIT_PRICE, UNIT_PRICE):
            issues.append(f"Order_items {item['id']} không khớp dữ liệu nghiệp vụ")
    expected_success = min(threads, INITIAL_STOCK)
    expected_out_of_stock = max(0, threads - INITIAL_STOCK)
    if success != expected_success or out_of_stock != expected_out_of_stock:
        issues.append("Số lượng thành công / hết hàng khác kỳ vọng")
    if conflict_errors or db_errors:
        issues.append("Còn lỗi xung đột chưa phục hồi hoặc lỗi cơ sở dữ liệu")
    return {
        "success": success, "out_of_stock": out_of_stock,
        "conflict_errors": conflict_errors, "db_errors": db_errors,
        "retry_count": sum(o.retries for o in outcomes),
        "final_stock": snapshot["final_stock"],
        "created_orders": len(orders), "created_items": len(items),
        "expected_success": expected_success, "expected_out_of_stock": expected_out_of_stock,
        "invariant_ok": not any(x for x in issues if x not in {
            "Số lượng thành công / hết hàng khác kỳ vọng",
            "Còn lỗi xung đột chưa phục hồi hoặc lỗi cơ sở dữ liệu"}),
        "pass": not issues,
        "error_details": " | ".join(issues + [o.detail[:180] for o in outcomes if o.detail])[:2500],
    }


class PostgresDB:
    def __init__(self, args, max_threads: int):
        try:
            import psycopg
        except ImportError as exc:
            raise RuntimeError('Thiếu psycopg. Chạy pip install "psycopg[binary]"') from exc
        self.psycopg = psycopg
        self.args = args
        self.pool = Queue()
        self.version = "unknown"
        self.connections = []
        # Tạo kết nối trước khi đo. Một thread sử dụng độc quyền một connection.
        try:
            for _ in range(max_threads):
                con = psycopg.connect(args.pg_dsn, autocommit=True, connect_timeout=10)
                with con.cursor() as c:
                    c.execute("SELECT current_database()")
                    require(c.fetchone()[0] == DB_NAME, f"Chỉ cho phép DB thử nghiệm {DB_NAME}")
                    c.execute("SHOW server_version")
                    self.version = c.fetchone()[0]
                    c.execute("SET lock_timeout = '20s'")
                    c.execute("SET statement_timeout = '30s'")
                self.connections.append(con)
                self.pool.put(con)
        except Exception:
            self.close()
            raise

    def close(self):
        for con in self.connections:
            try:
                con.close()
            except Exception:
                pass

    def _one_connection(self):
        return self.connections[0]

    def verify_dataset(self, tier: int | None):
        con = self._one_connection()
        with con.cursor() as c:
            c.execute("SELECT sku, price_vnd FROM products WHERE product_id = %s", (PRODUCT_ID,))
            product = c.fetchone()
            require(product == (TEST_SKU, UNIT_PRICE), "product_id=1 không khớp dataset gốc")
            c.execute("SELECT COUNT(*) FROM customers WHERE customer_id = %s", (CUSTOMER_ID,))
            require(c.fetchone()[0] == 1, "Thiếu customer_id=1")
            if tier is not None:
                c.execute("SELECT COUNT(*) FROM orders WHERE order_id < %s", (ID_BASE,))
                require(c.fetchone()[0] == tier, f"Dataset thực tế không có {tier} đơn lịch sử")

    def reset(self):
        con = self._one_connection()
        with con.transaction():
            with con.cursor() as c:
                c.execute("SELECT order_id, customer_id, status, total_vnd FROM orders WHERE order_id BETWEEN %s AND %s FOR UPDATE", (ID_BASE + 1, ID_MAX))
                for oid, cid, status, price in c.fetchall():
                    require((cid, status, price) == (CUSTOMER_ID, "COMPLETED", UNIT_PRICE), f"ID {oid} không phải order thử nghiệm, từ chối xóa")
                c.execute("SELECT order_item_id, order_id, product_id, quantity, unit_price_vnd, line_total_vnd FROM order_items WHERE order_item_id BETWEEN %s AND %s", (ID_BASE + 1, ID_MAX))
                for iid, oid, pid, qty, unit, line in c.fetchall():
                    require((iid, pid, qty, unit, line) == (oid, PRODUCT_ID, 1, UNIT_PRICE, UNIT_PRICE), f"Item {iid} không thuộc test, từ chối xóa")
                c.execute("SELECT COUNT(*) FROM order_items WHERE order_id BETWEEN %s AND %s AND order_item_id NOT BETWEEN %s AND %s", (ID_BASE + 1, ID_MAX, ID_BASE + 1, ID_MAX))
                require(c.fetchone()[0] == 0, "Phát hiện item có order_id thử nghiệm nhưng ID ngoài vùng bảo vệ; từ chối reset")
                c.execute("DELETE FROM order_items WHERE order_item_id BETWEEN %s AND %s", (ID_BASE + 1, ID_MAX))
                c.execute("DELETE FROM orders WHERE order_id BETWEEN %s AND %s", (ID_BASE + 1, ID_MAX))
                c.execute("UPDATE products SET stock_qty = %s WHERE product_id = %s", (INITIAL_STOCK, PRODUCT_ID))
                require(c.rowcount == 1, "Không reset được sản phẩm test")

    def attempt(self, n: int) -> Outcome:
        oid = ID_BASE + n
        con = self.pool.get()
        retry_count = 0
        try:
            for k in range(self.args.max_retries + 1):
                try:
                    with con.transaction():
                        with con.cursor() as c:
                            c.execute("SET TRANSACTION ISOLATION LEVEL READ COMMITTED")
                            c.execute("UPDATE products SET stock_qty = stock_qty - 1 WHERE product_id = %s AND stock_qty >= 1 RETURNING price_vnd", (PRODUCT_ID,))
                            row = c.fetchone()
                            if row is None:
                                return Outcome("out_of_stock", oid, retry_count)
                            price = row[0]
                            c.execute("INSERT INTO orders(order_id, customer_id, ordered_at, status, total_vnd) VALUES (%s, %s, now(), 'COMPLETED', %s)", (oid, CUSTOMER_ID, price))
                            c.execute("INSERT INTO order_items(order_item_id, order_id, product_id, quantity, unit_price_vnd, line_total_vnd) VALUES (%s, %s, %s, 1, %s, %s)", (oid, oid, PRODUCT_ID, price, price))
                    return Outcome("success", oid, retry_count)
                except self.psycopg.Error as exc:
                    state = getattr(exc, "sqlstate", "") or ""
                    if state in ("40001", "40P01", "55P03") and k < self.args.max_retries:
                        retry_count += 1
                        time.sleep(min(.003 * (2 ** min(k, 4)) + random.random() * .003, .08))
                        continue
                    label = "conflict_error" if state in ("40001", "40P01", "55P03") else "db_error"
                    return Outcome(label, oid, retry_count, f"PG SQLSTATE={state}: {str(exc)[:160]}")
                except Exception as exc:
                    return Outcome("db_error", oid, retry_count, f"PG {type(exc).__name__}: {str(exc)[:160]}")
            return Outcome("conflict_error", oid, retry_count, "PG: hết số lần retry")
        finally:
            self.pool.put(con)

    def snapshot(self):
        con = self._one_connection()
        with con.cursor() as c:
            c.execute("SELECT stock_qty FROM products WHERE product_id = %s", (PRODUCT_ID,))
            stock = c.fetchone()[0]
            c.execute("SELECT order_id, customer_id, status, total_vnd FROM orders WHERE order_id BETWEEN %s AND %s ORDER BY order_id", (ID_BASE + 1, ID_MAX))
            orders = [{"id": o, "customer_id": cu, "status": st, "total_vnd": price} for o, cu, st, price in c.fetchall()]
            c.execute("SELECT order_item_id, order_id, product_id, quantity, unit_price_vnd, line_total_vnd FROM order_items WHERE order_item_id BETWEEN %s AND %s ORDER BY order_item_id", (ID_BASE + 1, ID_MAX))
            items = [dict(zip(["id", "order_id", "product_id", "quantity", "unit_price_vnd", "line_total_vnd"], row)) for row in c.fetchall()]
        return {"final_stock": stock, "orders": orders, "items": items}


class MongoDB:
    def __init__(self, args, max_threads: int):
        try:
            from pymongo import MongoClient, ReturnDocument
        except ImportError as exc:
            raise RuntimeError("Thiếu pymongo. Chạy pip install pymongo") from exc
        require(args.mongo_db == DB_NAME, f"Chỉ cho phép MongoDB database {DB_NAME}")
        self.args = args
        self.ReturnDocument = ReturnDocument
        self.client = MongoClient(args.mongo_uri, maxPoolSize=max_threads, minPoolSize=0,
                                  maxConnecting=max_threads, serverSelectionTimeoutMS=10000,
                                  waitQueueTimeoutMS=30000, appname="BTL-CC-person3")
        hello = self.client.admin.command("hello")
        require(hello.get("setName") or hello.get("msg") == "isdbgrid",
                "MongoDB đang standalone: cần replica set (rs0) hoặc sharded cluster cho transaction")
        self.version = str(self.client.admin.command("buildInfo").get("version", "unknown"))
        self.d = self.client[args.mongo_db]
        self.orders = self.d.orders
        self.items = self.d.order_items
        self.products = self.d.products
        # Làm nóng pool với luồng chạy song song TRƯỚC khi đo.
        def ping(_):
            self.client.admin.command("ping")
        with concurrent.futures.ThreadPoolExecutor(max_workers=max_threads) as ex:
            list(ex.map(ping, range(max_threads)))

    def close(self):
        self.client.close()

    def verify_dataset(self, tier: int | None):
        product = self.products.find_one({"_id": PRODUCT_ID})
        require(product and (product.get("sku"), product.get("price_vnd")) == (TEST_SKU, UNIT_PRICE), "product_id=1 không khớp dataset gốc")
        require(self.d.customers.count_documents({"_id": CUSTOMER_ID}) == 1, "Thiếu customer_id=1")
        if tier is not None:
            count = self.orders.count_documents({"_id": {"$lt": ID_BASE}})
            require(count == tier, f"Dataset thực tế không có {tier} đơn lịch sử")

    @staticmethod
    def idfilter():
        return {"$gte": ID_BASE + 1, "$lte": ID_MAX}

    def reset(self):
        orders = list(self.orders.find({"_id": self.idfilter()}))
        for order in orders:
            require((order.get("customer_id"), order.get("status"), order.get("total_vnd")) == (CUSTOMER_ID, "COMPLETED", UNIT_PRICE),
                    f"ID {order['_id']} không phải order thử nghiệm, từ chối xóa")
        items = list(self.items.find({"_id": self.idfilter()}))
        for item in items:
            require((item.get("_id"), item.get("product_id"), item.get("quantity"), item.get("unit_price_vnd"), item.get("line_total_vnd")) ==
                    (item.get("order_id"), PRODUCT_ID, 1, UNIT_PRICE, UNIT_PRICE), f"Item {item['_id']} không thuộc test, từ chối xóa")
        for item in self.items.find({"order_id": self.idfilter()}):
            require(ID_BASE + 1 <= item["_id"] <= ID_MAX, "Item tham chiếu order test có ID ngoài vùng bảo vệ; từ chối reset")
        self.items.delete_many({"_id": self.idfilter()})
        self.orders.delete_many({"_id": self.idfilter()})
        require(self.products.update_one({"_id": PRODUCT_ID}, {"$set": {"stock_qty": INITIAL_STOCK}}).matched_count == 1,
                "Không reset được sản phẩm test")

    def attempt(self, n: int) -> Outcome:
        oid = ID_BASE + n
        invocations = 0
        def cb(session):
            nonlocal invocations
            invocations += 1  # with_transaction có thể gọi lại callback sau write conflict.
            product = self.products.find_one_and_update(
                {"_id": PRODUCT_ID, "stock_qty": {"$gte": 1}},
                {"$inc": {"stock_qty": -1}},
                return_document=self.ReturnDocument.AFTER, session=session)
            if product is None:
                return False
            price = product["price_vnd"]
            self.orders.insert_one({"_id": oid, "customer_id": CUSTOMER_ID,
                                    "ordered_at": datetime.now(timezone.utc),
                                    "status": "COMPLETED", "total_vnd": price}, session=session)
            self.items.insert_one({"_id": oid, "order_id": oid, "product_id": PRODUCT_ID,
                                   "quantity": 1, "unit_price_vnd": price,
                                   "line_total_vnd": price}, session=session)
            return True
        try:
            with self.client.start_session() as session:  # Session KHÔNG chia sẻ giữa các thread.
                result = session.with_transaction(cb)
            return Outcome("success" if result else "out_of_stock", oid, max(0, invocations - 1))
        except Exception as exc:
            retryable = (getattr(exc, "has_error_label", lambda x: False)("TransientTransactionError")
                         or getattr(exc, "code", None) in (112, 244))
            return Outcome("conflict_error" if retryable else "db_error", oid,
                           max(0, invocations - 1), f"Mongo {type(exc).__name__}: {str(exc)[:160]}")

    def snapshot(self):
        product = self.products.find_one({"_id": PRODUCT_ID})
        orders = [{"id": x["_id"], "customer_id": x.get("customer_id"),
                   "status": x.get("status"), "total_vnd": x.get("total_vnd")}
                  for x in self.orders.find({"_id": self.idfilter()})]
        items = [dict(id=x["_id"], order_id=x.get("order_id"), product_id=x.get("product_id"),
                      quantity=x.get("quantity"), unit_price_vnd=x.get("unit_price_vnd"),
                      line_total_vnd=x.get("line_total_vnd"))
                 for x in self.items.find({"_id": self.idfilter()})]
        return {"final_stock": product["stock_qty"], "orders": orders, "items": items}


def run_case(db, args, threads: int, repetition: int, run_id: str):
    db.reset()  # Không đưa reset/thiết lập kết nối vào số đo.
    gate = threading.Barrier(threads + 1, timeout=40)
    def worker(i: int) -> Outcome:
        try:
            gate.wait()
            return db.attempt(i)
        except Exception as exc:
            return Outcome("db_error", ID_BASE + i, detail=f"Thread {type(exc).__name__}: {str(exc)[:150]}")
    with concurrent.futures.ThreadPoolExecutor(max_workers=threads) as executor:
        futures = [executor.submit(worker, i) for i in range(1, threads + 1)]
        start = time.perf_counter()
        gate.wait()
        outcomes = [f.result() for f in futures]
        elapsed_ms = (time.perf_counter() - start) * 1000
    snapshot = db.snapshot()
    metrics = validate_snapshot(threads, outcomes, snapshot)
    row = {
        "run_id": run_id, "timestamp_utc": utcnow(), "dbms": args.db,
        "tier": args.tier or "not_checked", "test_case": CASES[threads],
        "repeat": repetition, "threads": threads, "initial_stock": INITIAL_STOCK,
        **metrics, "elapsed_ms": round(elapsed_ms, 3),
    }
    return row


def build_summary(rows: list[dict]) -> list[dict]:
    grouped = {}
    for row in rows:
        grouped.setdefault(row["test_case"], []).append(row)
    summary = []
    for case, group in grouped.items():
        timings = [float(x["elapsed_ms"]) for x in group if x["pass"]]
        summary.append({
            "dbms": group[0]["dbms"], "tier": group[0]["tier"], "test_case": case,
            "threads": group[0]["threads"], "runs": len(group),
            "pass_runs": sum(x["pass"] for x in group),
            "median_ms": round(statistics.median(timings), 3) if timings else None,
            "min_ms": round(min(timings), 3) if timings else None,
            "max_ms": round(max(timings), 3) if timings else None,
            "retry_count_total": sum(x["retry_count"] for x in group),
            "overall_pass": all(x["pass"] for x in group),
        })
    return summary


def save_outputs(rows: list[dict], args, run_id: str, db=None):
    path = Path(args.output_dir)
    path.mkdir(parents=True, exist_ok=True)
    tier_str = str(args.tier) if args.tier else "unknown"
    prefix = f"cc_{args.db}_{tier_str}_{run_id}"
    csv_file = path / f"{prefix}.csv"
    json_file = path / f"{prefix}.json"
    with csv_file.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(rows)
    summary = build_summary(rows)
    payload = {"run_id": run_id, "dbms": args.db, "tier": args.tier,
               "environment": {"os": platform.platform(), "python": platform.python_version(),
                               "cpu_logical_count": os.cpu_count(),
                               "server_version": getattr(db, "version", "not_available"),
                               "worker_connections_or_pool_max": max(x["threads"] for x in rows)},
               "cases": summary, "individual_runs": rows,
               "measurement_definition": "wall-clock elapsed of concurrently executing client requests; client initialization and reset excluded",
               "notes": ["Tạo sẵn N kết nối PostgreSQL / làm nóng Mongo connection pool trước giờ đo",
                         "Đếm lỗi do hết hàng riêng với lỗi tranh chấp/DB",
                         "PostgreSQL: READ COMMITTED, conditional UPDATE, bounded retry; MongoDB: with_transaction (driver retry tối đa ~120 s)",
                         "Không suy diễn MongoDB và PostgreSQL cùng cơ chế retry hoặc cùng overhead", 
                         "Kết quả DB được kiểm tra trước khi dọn dữ liệu thử nghiệm"]}
    json_file.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return csv_file, json_file, summary


def main(argv=None):
    p = argparse.ArgumentParser(description="Concurrency Control test cho dbms_sales_btl: CC01/CC02/CC03")
    p.add_argument("--db", choices=("postgres", "mongo"), required=True)
    selection = p.add_mutually_exclusive_group()
    selection.add_argument("--suite", action="store_true", help="Chạy lần lượt 5, 20, 50 yêu cầu đồng thời")
    selection.add_argument("--threads", type=int, choices=CASES.keys(), default=20)
    p.add_argument("--repeats", type=int, default=5, help="Ít nhất 5 lần cho mỗi test case")
    p.add_argument("--tier", type=int, choices=(1000, 10000, 50000), help="Xác nhận dữ liệu lịch sử được nạp đúng quy mô")
    p.add_argument("--pg-dsn", default=os.getenv("PG_DSN", "dbname=dbms_sales_btl host=localhost user=postgres"))
    p.add_argument("--mongo-uri", default=os.getenv("MONGO_URI", "mongodb://localhost:27017/?replicaSet=rs0"))
    p.add_argument("--mongo-db", default=DB_NAME)
    p.add_argument("--max-retries", type=int, default=20, help="Số lần retry xung đột PostgreSQL (MongoDB dùng with_transaction)")
    p.add_argument("--output-dir", default="results/concurrency")
    p.add_argument("--reset-only", action="store_true", help="Chỉ xóa data test và đặt stock về 10")
    p.add_argument("--keep-test-data", action="store_true", help="Giữ dữ liệu sau lần cuối để chụp minh chứng; cần reset lại sau")
    args = p.parse_args(argv)
    if args.repeats < 1:
        p.error("--repeats cần >= 1 (khuyến nghị >= 5)")
    if args.max_retries < 0 or args.max_retries > 100:
        p.error("--max-retries cần trong khoảng 0..100")
    thread_counts = [5, 20, 50] if args.suite else [args.threads]
    # reset-only chỉ cần một kết nối
    max_threads = 1 if args.reset_only else max(thread_counts)
    db = None
    verified = False
    rows = []
    run_id = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    try:
        db = PostgresDB(args, max_threads) if args.db == "postgres" else MongoDB(args, max_threads)
        db.verify_dataset(args.tier)
        verified = True
        if args.reset_only:
            db.reset()
            print(json.dumps({"db": args.db, "reset": True, "remaining_stock": db.snapshot()["final_stock"]}, ensure_ascii=False))
            return 0
        for threads in thread_counts:
            for repeat in range(1, args.repeats + 1):
                result = run_case(db, args, threads, repeat, run_id)
                rows.append(result)
                print(f"{args.db} {CASES[threads]} run={repeat}/{args.repeats}: "
                      f"PASS={result['pass']} success={result['success']} out_stock={result['out_of_stock']} "
                      f"conflict={result['conflict_errors']} db_err={result['db_errors']} "
                      f"stock={result['final_stock']} elapsed_ms={result['elapsed_ms']}", flush=True)
        csv_path, json_path, summary = save_outputs(rows, args, run_id, db)
        print("CSV:", csv_path)
        print("JSON:", json_path)
        print(json.dumps({"summary": summary}, ensure_ascii=False, indent=2))
        return 0 if all(x["pass"] for x in rows) else 1
    except Exception as exc:
        print(f"LỖI: {type(exc).__name__}: {exc}", file=sys.stderr)
        if rows:
            # Preserve successful partial evidence even on later setup failure.
            csv_path, json_path, _ = save_outputs(rows, args, run_id, db)
            print(f"Dữ liệu đã ghi: {csv_path}; {json_path}", file=sys.stderr)
        return 2
    finally:
        if db is not None:
            try:
                if verified and not args.keep_test_data:
                    db.reset()
            except Exception as exc:
                print(f"CẢNH BÁO: không cleanup được: {exc}. Chạy --reset-only trước test tiếp.", file=sys.stderr)
            db.close()


if __name__ == "__main__":
    sys.exit(main())
