import hashlib
import json
import time
import sqlite3
from typing import List, Dict, Any, Optional, Tuple
from pathlib import Path

class AuditLedger:
    def __init__(self, db_path: str = "audit_ledger.db"):
        self.db_path = db_path
        self._init_db()

    def _init_db(self):
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS audit_chain (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    event_id TEXT UNIQUE NOT NULL,
                    session_id TEXT NOT NULL,
                    event_type TEXT NOT NULL,
                    timestamp REAL NOT NULL,
                    risk_score REAL NOT NULL,
                    risk_state TEXT NOT NULL,
                    policy_recommendation TEXT NOT NULL,
                    reasons TEXT NOT NULL,
                    metadata_payload TEXT NOT NULL,
                    prev_hash TEXT NOT NULL,
                    current_hash TEXT NOT NULL
                )
            """)
            conn.commit()

    @staticmethod
    def calculate_hash(record_dict: Dict[str, Any], prev_hash: str) -> str:
        """Computes deterministic canonical SHA-256 hash including the prev_hash."""
        # Ensure keys are sorted for deterministic canonical JSON
        data = {
            "record": record_dict,
            "prev_hash": prev_hash
        }
        canonical_str = json.dumps(data, sort_keys=True)
        return hashlib.sha256(canonical_str.encode('utf-8')).hexdigest()

    def get_latest_block(self) -> Optional[Dict[str, Any]]:
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT event_id, current_hash FROM audit_chain ORDER BY id DESC LIMIT 1")
            row = cursor.fetchone()
            if row:
                return {"event_id": row[0], "current_hash": row[1]}
        return None

    def append_event(
        self,
        event_id: str,
        session_id: str,
        event_type: str,
        risk_score: float,
        risk_state: str,
        policy_recommendation: str,
        reasons: List[str],
        metadata_payload: Dict[str, Any]
    ) -> Dict[str, Any]:
        latest = self.get_latest_block()
        prev_hash = latest["current_hash"] if latest else "0" * 64
        timestamp = time.time()

        record_payload = {
            "event_id": event_id,
            "session_id": session_id,
            "event_type": event_type,
            "timestamp": timestamp,
            "risk_score": risk_score,
            "risk_state": risk_state,
            "policy_recommendation": policy_recommendation,
            "reasons": reasons,
            "metadata": metadata_payload
        }

        current_hash = self.calculate_hash(record_payload, prev_hash)

        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO audit_chain (
                    event_id, session_id, event_type, timestamp,
                    risk_score, risk_state, policy_recommendation,
                    reasons, metadata_payload, prev_hash, current_hash
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                event_id,
                session_id,
                event_type,
                timestamp,
                risk_score,
                risk_state,
                policy_recommendation,
                json.dumps(reasons),
                json.dumps(metadata_payload),
                prev_hash,
                current_hash
            ))
            conn.commit()

        record_payload["prev_hash"] = prev_hash
        record_payload["current_hash"] = current_hash
        return record_payload

    def verify_integrity(self) -> Tuple[bool, Optional[str], int]:
        """
        Walks the entire chain from genesis to tip to confirm all hashes match.
        Returns: (is_valid, tampered_event_id_or_none, total_events_checked)
        """
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT event_id, session_id, event_type, timestamp,
                       risk_score, risk_state, policy_recommendation,
                       reasons, metadata_payload, prev_hash, current_hash
                FROM audit_chain ORDER BY id ASC
            """)
            rows = cursor.fetchall()

        if not rows:
            return True, None, 0

        expected_prev_hash = "0" * 64
        for row in rows:
            event_id, session_id, event_type, timestamp, risk_score, risk_state, policy_rec, reasons_raw, meta_raw, prev_hash, current_hash = row

            if prev_hash != expected_prev_hash:
                return False, event_id, len(rows)

            record_payload = {
                "event_id": event_id,
                "session_id": session_id,
                "event_type": event_type,
                "timestamp": timestamp,
                "risk_score": risk_score,
                "risk_state": risk_state,
                "policy_recommendation": policy_rec,
                "reasons": json.loads(reasons_raw),
                "metadata": json.loads(meta_raw)
            }

            recomputed_hash = self.calculate_hash(record_payload, prev_hash)
            if recomputed_hash != current_hash:
                return False, event_id, len(rows)

            expected_prev_hash = current_hash

        return True, None, len(rows)

    def tamper_event_for_demo(self, event_id: str, tampered_score: float = 10.0) -> bool:
        """Simulates tampering by deliberately modifying a database record."""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute("UPDATE audit_chain SET risk_score = ? WHERE event_id = ?", (tampered_score, event_id))
            conn.commit()
            return cursor.rowcount > 0

    def get_all_events(self, limit: int = 50) -> List[Dict[str, Any]]:
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT event_id, session_id, event_type, timestamp,
                       risk_score, risk_state, policy_recommendation,
                       reasons, metadata_payload, prev_hash, current_hash
                FROM audit_chain ORDER BY id DESC LIMIT ?
            """, (limit,))
            rows = cursor.fetchall()

        events = []
        for r in rows:
            events.append({
                "event_id": r[0],
                "session_id": r[1],
                "event_type": r[2],
                "timestamp": r[3],
                "risk_score": r[4],
                "risk_state": r[5],
                "policy_recommendation": r[6],
                "reasons": json.loads(r[7]),
                "metadata": json.loads(r[8]),
                "prev_hash": r[9],
                "current_hash": r[10]
            })
        return events
