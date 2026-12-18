"""Finance module Pydantic schemas."""

from pydantic import BaseModel, Field


class MonthlyBudgetUpdate(BaseModel):
    salary: float = Field(ge=0, description="Monthly salary or income")
    savings: float = Field(ge=0, description="Planned monthly savings")


class ExpenseCreate(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    amount: float = Field(gt=0)


class ExpenseTogglePaid(BaseModel):
    is_paid: bool


class ExpenseItem(BaseModel):
    id: str
    title: str
    amount: float
    is_paid: bool = False


class FinanceSummaryResponse(BaseModel):
    month_year: str
    salary: float
    savings: float
    total_expenses: float
    remaining_balance: float
    expenses: list[ExpenseItem] = Field(default_factory=list)
