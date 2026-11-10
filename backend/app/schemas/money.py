from typing import Annotated

from pydantic import PlainSerializer

MAX_SAFE_JSON_INTEGER = 9_007_199_254_740_991


def serialize_money(value: int) -> int | str:
    """Keep ordinary API values numeric and preserve larger BIGINTs exactly."""
    if -MAX_SAFE_JSON_INTEGER <= value <= MAX_SAFE_JSON_INTEGER:
        return value
    return str(value)


MoneyValue = Annotated[
    int,
    PlainSerializer(serialize_money, return_type=int | str, when_used="json"),
]
