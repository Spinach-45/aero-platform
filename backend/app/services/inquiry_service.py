from typing import List, Optional
from app.repositories import inquiry_repo, product_repo

SHIPPING_FEE = 150


def list_inquiries() -> List[dict]:
    return inquiry_repo.fetch_inquiries()


def create_inquiry(payload: dict) -> dict:
    product = product_repo.fetch_product_by_id(payload["product_id"])
    if not product:
        raise ValueError(f"找不到產品編號 {payload['product_id']}")
    # 已下架商品不可再詢價（前端選單雖已過濾，後端仍要把關）
    if not product["is_active"]:
        raise ValueError(f"產品 {payload['product_id']} 已下架，無法詢價")

    # 金額以後端為準：單價 x 數量 + 固定運費，不信任前端傳來的數字
    payload = {**payload, "estimated_total": int(product["price"]) * int(payload["quantity"]) + SHIPPING_FEE}
    return inquiry_repo.insert_inquiry(payload)


def reply_inquiry(inquiry_id: int, status: str, admin_reply: str) -> Optional[dict]:
    return inquiry_repo.update_inquiry_reply(inquiry_id, status=status, admin_reply=admin_reply)
