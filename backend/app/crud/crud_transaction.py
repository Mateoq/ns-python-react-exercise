from typing import List

from sqlalchemy import text
from sqlalchemy.orm import Session, joinedload

from app.models.transaction import Transaction
from app.schemas.transaction import TransactionCreate, TransactionUpdate

GRID_SORT_COLUMNS = {
    "date": "transactions.date",
    "description": "transactions.description",
    "amount": "transactions.amount",
    "category": "categories.name",
}
GRID_SORT_DIRECTIONS = {"asc": "ASC", "desc": "DESC"}


def get_transaction(db: Session, transaction_id: int):
    return (
        db.query(Transaction)
        .options(joinedload(Transaction.category_rel))
        .filter(Transaction.id == transaction_id)
        .first()
    )


def get_transactions(db: Session, skip: int = 0, limit: int = 100) -> List[Transaction]:
    return (
        db.query(Transaction)
        .options(joinedload(Transaction.category_rel))
        .offset(skip)
        .limit(limit)
        .all()
    )


def get_transaction_grid(
    db: Session,
    page: int = 1,
    size: int = 10,
    sort_by: str = "date",
    sort_order: str = "desc",
):
    sort_column = GRID_SORT_COLUMNS[sort_by]
    sort_direction = GRID_SORT_DIRECTIONS[sort_order]
    offset = (page - 1) * size

    total = db.execute(text("SELECT COUNT(*) FROM transactions")).scalar_one()
    query = text(
        f"""
        SELECT
            transactions.id,
            transactions.date,
            transactions.description,
            transactions.amount,
            categories.name AS category,
            COALESCE(
                ARRAY_AGG(tags.name ORDER BY tags.name)
                    FILTER (WHERE tags.id IS NOT NULL),
                ARRAY[]::varchar[]
            ) AS tags
        FROM transactions
        JOIN categories ON categories.id = transactions.category_id
        LEFT JOIN transaction_tags
            ON transaction_tags.transaction_id = transactions.id
        LEFT JOIN tags ON tags.id = transaction_tags.tag_id
        GROUP BY transactions.id, categories.name
        ORDER BY {sort_column} {sort_direction}, transactions.id ASC
        LIMIT :size OFFSET :offset
        """
    )
    rows = db.execute(query, {"size": size, "offset": offset}).mappings().all()

    return {"items": [dict(row) for row in rows], "total": total}


def create_transaction(db: Session, transaction: TransactionCreate, user_id: int):
    db_transaction = Transaction(**transaction.model_dump())
    db.add(db_transaction)
    db.commit()
    db.refresh(db_transaction)
    return db_transaction


def update_transaction(db: Session, transaction_id: int, transaction: TransactionUpdate):
    db_transaction = db.query(Transaction).filter(Transaction.id == transaction_id).first()
    if db_transaction:
        for key, value in transaction.model_dump().items():
            setattr(db_transaction, key, value)
        db.commit()
        db.refresh(db_transaction)
    return db_transaction


def delete_transaction(db: Session, transaction_id: int):
    db_transaction = (
        db.query(Transaction)
        .options(joinedload(Transaction.category_rel))
        .filter(Transaction.id == transaction_id)
        .first()
    )
    if db_transaction:
        db.delete(db_transaction)
        db.commit()
    return db_transaction
