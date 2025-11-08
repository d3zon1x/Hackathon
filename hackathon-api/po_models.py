from datetime import date as dt_date
from decimal import Decimal

from sqlalchemy import Date, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base

# purchase order model with structure: po_id, vendor_name, date, total_amount, items
class PurchaseOrder(Base):
    __tablename__ = "purchase_orders"

    po_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    vendor_name: Mapped[str] = mapped_column(String(255), nullable=False)
    date: Mapped[dt_date] = mapped_column(Date, nullable=False)
    total_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    items: Mapped[str] = mapped_column(Text, nullable=False)

    invoices: Mapped[list["Invoice"]] = relationship(
        "Invoice",
        back_populates="matched_po",
        cascade="all, delete-orphan",
    )

# invoice model with structure: invoice_id, vendor_name, invoice_date, total_amount
class Invoice(Base): 
    __tablename__ = "invoices"

    invoice_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    vendor_name: Mapped[str] = mapped_column(String(255), nullable=False)
    invoice_date: Mapped[dt_date] = mapped_column(Date, nullable=False)
    total_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    matched_po_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("purchase_orders.po_id", ondelete="SET NULL"),
        nullable=True,
    )
    match_status: Mapped[str] = mapped_column(String(50), nullable=False, default="pending")
    discrepancies: Mapped[str | None] = mapped_column(Text, nullable=True)

    matched_po: Mapped[PurchaseOrder | None] = relationship(
        "PurchaseOrder",
        back_populates="invoices",
    )
    reconciliation_results: Mapped[list["ReconciliationResult"]] = relationship(
        "ReconciliationResult",
        back_populates="invoice",
        cascade="all, delete-orphan",
    )

# reconciliation result model with structure: result_id, invoice_id, po_id, match_score, discrepancy_details
class ReconciliationResult(Base):
    __tablename__ = "reconciliation_results"

    result_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    invoice_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("invoices.invoice_id", ondelete="CASCADE"),
        nullable=False,
    )
    po_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("purchase_orders.po_id", ondelete="CASCADE"),
        nullable=False,
    )
    match_score: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    discrepancy_details: Mapped[str | None] = mapped_column(Text, nullable=True)

    invoice: Mapped[Invoice] = relationship("Invoice", back_populates="reconciliation_results")
    purchase_order: Mapped[PurchaseOrder] = relationship("PurchaseOrder")
