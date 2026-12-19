"""Finance module Pydantic schemas."""

from pydantic import BaseModel, Field


class MonthlyBudgetUpdate(BaseModel):
    salary: float = Field(ge=0, description="Monthly salary or income")
    savings: float = Field(ge=0, description="Confirmed monthly savings")


class ExpenseCreate(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    amount: float = Field(gt=0)
    is_recurring: bool = False


class ExpenseUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=160)
    amount: float | None = Field(default=None, gt=0)
    is_paid: bool | None = None
    is_recurring: bool | None = None


class ExpenseItem(BaseModel):
    id: str
    title: str
    amount: float
    is_paid: bool = False
    is_recurring: bool = False


class FinanceSummaryResponse(BaseModel):
    month_year: str
    salary: float
    savings: float
    total_expenses: float
    remaining_balance: float
    expenses: list[ExpenseItem] = Field(default_factory=list)
