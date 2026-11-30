// Only after mongodump successfully creates backed-up BSON.
const d=db.getSiblingDB('dbms_sales_btl');
printjson(d.btl_lab_recovery.deleteOne({_id:'BTL_RC01'}));
printjson(d.btl_lab_recovery.findOne({_id:'BTL_RC01'}));
