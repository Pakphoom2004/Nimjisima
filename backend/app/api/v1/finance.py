"""Finance API v1 routes (ready to replace or augment direct Supabase calls)."""

from fastapi import APIRouter
from app.schemas.finance import FinanceSummaryResponse, MonthlyBudgetUpdate
from app.services.finance_service import finance_service

router = APIRouter(prefix="/finance", tags=["Finance"])


@router.get("/monthly/{month_year}", response_model=FinanceSummaryResponse)
async def get_monthly_finance(month_year: str) -> FinanceSummaryResponse:
    """Return a clean empty monthly finance summary structure for the requested YYYY-MM period."""
    return finance_service.calculate_summary(
        month_year=month_year,
        salary=0,
        savings=0,
        expenses=[],
    )


@router.put("/monthly/{month_year}", response_model=FinanceSummaryResponse)
async def update_monthly_budget(
    month_year: str,
    payload: MonthlyBudgetUpdate,
) -> FinanceSummaryResponse:
    """Recalculate monthly summary after updating salary or savings."""
    return finance_service.calculate_summary(
        month_year=month_year,
        salary=payload.salary,
        savings=payload.savings,
        expenses=[],
    )
