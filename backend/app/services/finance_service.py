"""Finance business logic service (Phase 1 stub ready for Supabase persistence)."""

from app.schemas.finance import ExpenseItem, FinanceSummaryResponse


class FinanceService:
    """Computes monthly financial summaries cleanly outside route handlers."""

    def calculate_summary(
        self,
        month_year: str,
        salary: float,
        savings: float,
        expenses: list[ExpenseItem],
    ) -> FinanceSummaryResponse:
        total_expenses = sum(item.amount for item in expenses)
        remaining_balance = salary - savings - total_expenses
        return FinanceSummaryResponse(
            month_year=month_year,
            salary=salary,
            savings=savings,
            total_expenses=total_expenses,
            remaining_balance=remaining_balance,
            expenses=expenses,
        )


finance_service = FinanceService()
