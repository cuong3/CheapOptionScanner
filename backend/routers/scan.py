import asyncio
import logging
from datetime import datetime

from fastapi import APIRouter

from models import ScanStatus

logger = logging.getLogger(__name__)

router = APIRouter(tags=["scan"])

_scan_state = {
    "running": False,
    "last_run": None,
    "symbols_scanned": 0,
}


def _run_full_scan():
    from scanner.signals import scan_signals
    from scanner.options import scan_options_for_signals
    from scanner.scoring import score_and_store

    _scan_state["running"] = True
    try:
        # Phase 1: Signal scan
        triggered = scan_signals()
        _scan_state["symbols_scanned"] = len(triggered)

        # Phase 2: Options scan (only if IB Gateway available)
        if triggered:
            try:
                opportunities = scan_options_for_signals(triggered)
                # Phase 3: Score and store
                if opportunities:
                    score_and_store(opportunities, triggered)
            except Exception as e:
                logger.error(f"Options scan failed (signals still saved): {e}")

        _scan_state["last_run"] = datetime.utcnow().isoformat(timespec="seconds")
    except Exception as e:
        logger.error(f"Scan failed: {e}")
    finally:
        _scan_state["running"] = False


@router.post("/scan")
async def trigger_scan():
    if _scan_state["running"]:
        return {"message": "Scan already running"}
    asyncio.get_event_loop().run_in_executor(None, _run_full_scan)
    return {"message": "Scan started"}


@router.get("/scan/status", response_model=ScanStatus)
def scan_status():
    return ScanStatus(
        running=_scan_state["running"],
        last_run=_scan_state["last_run"],
        symbols_scanned=_scan_state["symbols_scanned"],
    )
