import { useEffect, useMemo, useRef, useState } from "react";
import { makeRandomTestParticipants } from "./Testdata";

const INTERVAL = 60;
const CHILD_LIMIT_DEFAULT = 13;
const MAX_ACTIVE_DEFAULT = 8;
const STORAGE_KEY = "paskeskirenn_local_v9";

function pad2(n) {
  return String(n).padStart(2, "0");
}

function fmtMs(ms) {
  if (ms == null) return "-";
  const sec = Math.round(ms / 1000);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;

  if (h > 0) return `${h}:${pad2(m)}:${pad2(s)}`;
  return `${m}:${pad2(s)}`;
}

function parseTimeInput(text) {
  const t = String(text ?? "").trim();
  if (!t) return null;

  if (t.includes(":")) {
    const parts = t.split(":").map((x) => x.trim());
    if (parts.some((p) => p === "" || !/^\d+$/.test(p))) return null;

    if (parts.length === 2) {
      const m = Number(parts[0]);
      const s = Number(parts[1]);
      return (m * 60 + s) * 1000;
    }

    if (parts.length === 3) {
      const h = Number(parts[0]);
      const m = Number(parts[1]);
      const s = Number(parts[2]);
      return (h * 3600 + m * 60 + s) * 1000;
    }

    return null;
  }

  if (!/^\d+$/.test(t)) return null;
  return Number(t) * 1000;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function calcTimes(p) {
  if (p.startOffsetMs == null) {
    return {
      r1: null,
      r2: null,
      total: null,
      idealDiffSec: null,
      finished: false,
    };
  }

  const r1 = p.lap1OffsetMs != null ? p.lap1OffsetMs - p.startOffsetMs : null;
  const r2 =
    p.finishOffsetMs != null && p.lap1OffsetMs != null
      ? p.finishOffsetMs - p.lap1OffsetMs
      : null;
  const total = p.finishOffsetMs != null ? p.finishOffsetMs - p.startOffsetMs : null;

  const idealDiffSec =
    r1 != null && r2 != null
      ? Math.abs(Math.round(r1 / 1000) - Math.round(r2 / 1000))
      : null;

  return {
    r1,
    r2,
    total,
    idealDiffSec,
    finished: p.finishOffsetMs != null,
  };
}

function getNextAvailableStartNr(participants) {
  const used = new Set(
    participants
      .map((p) => Number(p.startNr))
      .filter((n) => Number.isFinite(n) && n > 0)
  );

  let nr = 1;
  while (used.has(nr)) nr += 1;
  return nr;
}

function getInitialMode(savedMode) {
  if (savedMode === "manual") return "manual";
  return "fixed-auto";
}

function getNextWholeMinuteOffset(currentOffsetMs) {
  const minuteMs = INTERVAL * 1000;
  if (currentOffsetMs <= 0) return minuteMs;
  return Math.ceil(currentOffsetMs / minuteMs) * minuteMs;
}

const colors = {
  pageBg: "#111827",
  cardBg: "#1f2937",
  cardBgAlt: "#243042",
  border: "#4b5563",
  text: "#f9fafb",
  textMuted: "#d1d5db",
  inputBg: "#0f172a",
  inputBorder: "#6b7280",
  greenBg: "#166534",
  greenBorder: "#22c55e",
  grayBg: "#374151",
  grayBorder: "#6b7280",
  redBg: "#991b1b",
  redBorder: "#ef4444",
  childBg: "#7c2d12",
  openBg: "#1d4ed8",
};

const pageStyle = {
  padding: 16,
  maxWidth: 760,
  margin: "0 auto",
  fontFamily: "Arial, sans-serif",
  color: colors.text,
  background: colors.pageBg,
  minHeight: "100vh",
};

const clockBoxStyle = {
  fontSize: 42,
  fontWeight: 700,
  marginBottom: 16,
  padding: 16,
  border: `2px solid ${colors.border}`,
  borderRadius: 12,
  textAlign: "center",
  background: "#0b1220",
  color: colors.text,
};

const cardStyle = {
  border: `1px solid ${colors.border}`,
  borderRadius: 12,
  padding: 12,
  background: colors.cardBg,
  color: colors.text,
};

const labelStyle = {
  display: "block",
  fontSize: 14,
  marginBottom: 6,
  color: colors.textMuted,
};

const inputStyle = {
  width: "100%",
  padding: 12,
  fontSize: 16,
  borderRadius: 10,
  border: `1px solid ${colors.inputBorder}`,
  background: colors.inputBg,
  color: colors.text,
  boxSizing: "border-box",
};

const selectStyle = {
  width: "100%",
  padding: 12,
  fontSize: 16,
  borderRadius: 10,
  border: `1px solid ${colors.inputBorder}`,
  background: colors.inputBg,
  color: colors.text,
  boxSizing: "border-box",
};

const bigButtonStyle = {
  padding: "16px 18px",
  fontSize: 20,
  fontWeight: 700,
  borderRadius: 12,
  border: `1px solid ${colors.grayBorder}`,
  background: colors.grayBg,
  color: colors.text,
};

const bigGreenButtonStyle = {
  padding: "18px 20px",
  fontSize: 22,
  fontWeight: 700,
  borderRadius: 12,
  border: `1px solid ${colors.greenBorder}`,
  background: colors.greenBg,
  color: colors.text,
};

const smallButtonStyle = {
  padding: "10px 12px",
  fontSize: 15,
  borderRadius: 10,
  border: `1px solid ${colors.grayBorder}`,
  background: colors.grayBg,
  color: colors.text,
};

const dangerButtonStyle = {
  padding: "12px 14px",
  fontSize: 16,
  borderRadius: 10,
  border: `1px solid ${colors.redBorder}`,
  background: colors.redBg,
  color: colors.text,
};

const compactActionButtonStyle = {
  padding: "10px 12px",
  fontSize: 14,
  fontWeight: 700,
  borderRadius: 8,
  border: `1px solid ${colors.grayBorder}`,
  background: colors.grayBg,
  color: colors.text,
  minWidth: 58,
};

const compactGoalButtonStyle = {
  padding: "10px 12px",
  fontSize: 14,
  fontWeight: 700,
  borderRadius: 8,
  border: `1px solid ${colors.greenBorder}`,
  background: colors.greenBg,
  color: colors.text,
  minWidth: 58,
};

const compactManualButtonStyle = {
  padding: "6px 8px",
  fontSize: 12,
  borderRadius: 8,
  border: `1px solid ${colors.grayBorder}`,
  background: colors.grayBg,
  color: colors.text,
};

const tabButtonStyle = (active) => ({
  padding: "10px 12px",
  fontSize: 15,
  fontWeight: active ? 700 : 500,
  borderRadius: 10,
  border: active
    ? `1px solid ${colors.greenBorder}`
    : `1px solid ${colors.grayBorder}`,
  background: active ? colors.greenBg : colors.grayBg,
  color: colors.text,
});

const pillStyle = (kind) => ({
  display: "inline-block",
  padding: "3px 8px",
  fontSize: 12,
  borderRadius: 999,
  marginLeft: 8,
  background: kind === "child" ? colors.childBg : colors.openBg,
  color: colors.text,
  border: `1px solid ${colors.border}`,
});

const mutedCardStyle = {
  border: `1px dashed ${colors.border}`,
  borderRadius: 12,
  padding: 12,
  background: colors.cardBgAlt,
  color: colors.textMuted,
  fontStyle: "italic",
};

export default function App() {
  const saved = loadState();

  const [participants, setParticipants] = useState(saved?.participants ?? []);
  const [childLimit, setChildLimit] = useState(saved?.childLimit ?? CHILD_LIMIT_DEFAULT);
  const [raceStarted, setRaceStarted] = useState(saved?.raceStarted ?? false);
  const [t0, setT0] = useState(saved?.t0 ?? null);
  const [tFinish, setTFinish] = useState(saved?.tFinish ?? null);
  const [nextSlotIndex, setNextSlotIndex] = useState(saved?.nextSlotIndex ?? 0);
  const [mode, setMode] = useState(() => getInitialMode(saved?.mode));
  const [history, setHistory] = useState(saved?.history ?? []);
  const [maxActive, setMaxActive] = useState(saved?.maxActive ?? MAX_ACTIVE_DEFAULT);
  const [allowOverride, setAllowOverride] = useState(saved?.allowOverride ?? false);
  const [view, setView] = useState(saved?.view ?? "registration");

  const [newNr, setNewNr] = useState(() =>
    String(getNextAvailableStartNr(saved?.participants ?? []))
  );
  const [newName, setNewName] = useState("");
  const [newAge, setNewAge] = useState("");

  const [manualStartNr, setManualStartNr] = useState("");
  const [manualType, setManualType] = useState("lap1");
  const [manualTime, setManualTime] = useState("");

  const [showFinished, setShowFinished] = useState(false);
  const [actionLock, setActionLock] = useState(false);

  const [now, setNow] = useState(Date.now());

  const startNrRef = useRef(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 300);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const stateToSave = {
      participants,
      childLimit,
      raceStarted,
      t0,
      tFinish,
      nextSlotIndex,
      mode,
      history,
      maxActive,
      allowOverride,
      view,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
  }, [
    participants,
    childLimit,
    raceStarted,
    t0,
    tFinish,
    nextSlotIndex,
    mode,
    history,
    maxActive,
    allowOverride,
    view,
  ]);

  useEffect(() => {
    if (view === "registration") {
      window.setTimeout(() => {
        startNrRef.current?.focus();
      }, 50);
    }
  }, [view]);

  function withActionLock(fn) {
    if (actionLock) return;
    setActionLock(true);
    try {
      fn();
    } finally {
      window.setTimeout(() => setActionLock(false), 700);
    }
  }

  function isChild(p) {
    return typeof p.age === "number" && p.age < childLimit;
  }

  const raceOffsetMs =
    t0 == null
      ? 0
      : tFinish != null
      ? Math.max(0, tFinish - t0)
      : Math.max(0, now - t0);

  const activeParticipants = useMemo(() => {
    return participants.filter(
      (p) => p.startOffsetMs != null && p.finishOffsetMs == null
    );
  }, [participants]);

  const activeCount = activeParticipants.length;

  const finishedParticipants = useMemo(() => {
    return participants
      .filter((p) => p.finishOffsetMs != null)
      .map((p) => ({ p, ...calcTimes(p) }))
      .sort((a, b) => {
        if ((a.p.finishOffsetMs ?? 0) !== (b.p.finishOffsetMs ?? 0)) {
          return (b.p.finishOffsetMs ?? 0) - (a.p.finishOffsetMs ?? 0);
        }
        return a.p.startNr - b.p.startNr;
      });
  }, [participants]);

  const nextToStart = useMemo(() => {
    return participants.find((p) => p.startOffsetMs == null) || null;
  }, [participants]);

  const nextAutoSlotOffsetMs = useMemo(() => {
    if (mode !== "fixed-auto") return null;
    if (t0 == null) return nextSlotIndex * INTERVAL * 1000;
    const base = getNextWholeMinuteOffset(raceOffsetMs);
    const skipped = nextSlotIndex * INTERVAL * 1000;
    return Math.max(base, skipped);
  }, [mode, t0, raceOffsetMs, nextSlotIndex]);

  function getSlotNumber(p) {
    if (p.startOffsetMs == null) return null;
    return Math.round(p.startOffsetMs / (INTERVAL * 1000)) + 1;
  }

  function formatStartLabel(p) {
    if (p.startOffsetMs == null) return "-";

    if (mode === "manual") {
      return `S ${fmtMs(p.startOffsetMs)}`;
    }

    const slot = getSlotNumber(p);
    return `S${slot} ${fmtMs(p.startOffsetMs)}`;
  }

  function addParticipant() {
    const nr = Number(newNr);
    const name = newName.trim();

    if (!Number.isFinite(nr) || nr <= 0 || !name) {
      alert("Fyll inn startnr og navn.");
      return;
    }

    if (participants.some((p) => p.startNr === nr)) {
      alert("Startnummer finnes allerede.");
      return;
    }

    const ageStr = newAge.trim();
    const ageNum = ageStr === "" ? null : Number(ageStr);

    if (
      ageStr !== "" &&
      (!Number.isFinite(ageNum) || ageNum < 0 || ageNum > 120)
    ) {
      alert("Alder må være et tall mellom 0 og 120.");
      return;
    }

    const updated = [
      ...participants,
      {
        startNr: nr,
        name,
        age: ageNum,
        startOffsetMs: null,
        lap1OffsetMs: null,
        finishOffsetMs: null,
      },
    ].sort((a, b) => a.startNr - b.startNr);

    setParticipants(updated);
    setNewNr(String(getNextAvailableStartNr(updated)));
    setNewName("");
    setNewAge("");

    window.setTimeout(() => {
      startNrRef.current?.focus();
    }, 0);
  }

  function removeParticipant(startNr) {
    if (raceStarted) {
      alert("Du kan ikke slette deltakere etter start.");
      return;
    }

    const updated = participants.filter((p) => p.startNr !== startNr);
    setParticipants(updated);
    setNewNr(String(getNextAvailableStartNr(updated)));
  }

  function startRace() {
    if (participants.length === 0) {
      alert("Ingen deltakere registrert.");
      return;
    }

    setRaceStarted(true);
    setT0(null);
    setTFinish(null);
    setNextSlotIndex(0);
    setHistory([]);
    setView("secretariat");
    setShowFinished(false);
  }

  function startNext() {
    if (!raceStarted) {
      alert("Start rennet først.");
      return;
    }

    if (!nextToStart) {
      alert("Ingen flere deltakere.");
      return;
    }

    if (!allowOverride && activeCount >= maxActive) {
      alert(`Maks aktive i løypa er ${maxActive}.`);
      return;
    }

    const nowMs = Date.now();

    let actualT0 = t0;
    if (actualT0 == null) {
      actualT0 = nowMs;
      setT0(actualT0);
      setTFinish(null);
    }

    let startOffsetMs;
    if (mode === "manual") {
      startOffsetMs = Math.round((nowMs - actualT0) / 1000) * 1000;
    } else {
      const currentOffsetMs = Math.max(0, nowMs - actualT0);
      const baseAutoSlot = getNextWholeMinuteOffset(currentOffsetMs);
      const skippedAutoSlots = nextSlotIndex * INTERVAL * 1000;
      startOffsetMs = Math.max(baseAutoSlot, skippedAutoSlots);
    }

    setParticipants((old) =>
      old.map((p) =>
        p.startNr === nextToStart.startNr ? { ...p, startOffsetMs } : p
      )
    );

    setHistory((h) => [
      ...h,
      {
        type: "start",
        startNr: nextToStart.startNr,
        prevSlotIndex: nextSlotIndex,
      },
    ]);

    if (mode === "fixed-auto") {
      setNextSlotIndex((s) => s + 1);
    }
  }

  useEffect(() => {
    if (mode !== "fixed-auto") return;
    if (!raceStarted) return;
    if (t0 == null) return;
    if (!nextToStart) return;
    if (!allowOverride && activeCount >= maxActive) return;
    if (nextAutoSlotOffsetMs == null) return;
    if (raceOffsetMs < nextAutoSlotOffsetMs) return;

    setParticipants((old) =>
      old.map((p) =>
        p.startNr === nextToStart.startNr
          ? { ...p, startOffsetMs: nextAutoSlotOffsetMs }
          : p
      )
    );

    setHistory((h) => [
      ...h,
      {
        type: "start",
        startNr: nextToStart.startNr,
        prevSlotIndex: nextSlotIndex,
      },
    ]);

    setNextSlotIndex((s) => s + 1);
  }, [
    mode,
    raceStarted,
    t0,
    nextToStart,
    nextSlotIndex,
    nextAutoSlotOffsetMs,
    raceOffsetMs,
    allowOverride,
    activeCount,
    maxActive,
  ]);

  function skipSlot() {
    if (!raceStarted || !nextToStart) return;
    if (mode !== "fixed-auto") return;
    setHistory((h) => [...h, { type: "skip", prevSlotIndex: nextSlotIndex }]);
    setNextSlotIndex((s) => s + 1);
  }

  function recordLap1(startNr) {
    if (!raceStarted || t0 == null) return;

    const ms = Math.round((Date.now() - t0) / 1000) * 1000;

    setParticipants((old) =>
      old.map((p) =>
        p.startNr === startNr ? { ...p, lap1OffsetMs: ms } : p
      )
    );
    setHistory((h) => [...h, { type: "lap1", startNr }]);
  }

  function recordFinish(startNr) {
    if (!raceStarted || t0 == null) return;

    const nowMs = Date.now();
    const ms = Math.round((nowMs - t0) / 1000) * 1000;

    setParticipants((old) => {
      const updated = old.map((p) =>
        p.startNr === startNr ? { ...p, finishOffsetMs: ms } : p
      );

      const allFinished =
        updated.length > 0 &&
        updated.every(
          (p) => p.startOffsetMs != null && p.finishOffsetMs != null
        );

      if (allFinished) {
        setTFinish(nowMs);
      }

      return updated;
    });

    setHistory((h) => [...h, { type: "finish", startNr }]);
  }

  function setManualTimeForParticipant(startNr, type, offset) {
    setParticipants((old) => {
      const updated = old.map((p) => {
        if (p.startNr !== startNr) return p;
        if (type === "lap1") return { ...p, lap1OffsetMs: offset };
        return { ...p, finishOffsetMs: offset };
      });

      if (type === "finish" && t0 != null) {
        const allFinished =
          updated.length > 0 &&
          updated.every(
            (p) => p.startOffsetMs != null && p.finishOffsetMs != null
          );

        if (allFinished) {
          setTFinish(t0 + offset);
        }
      }

      return updated;
    });

    setHistory((h) => [
      ...h,
      { type: type === "lap1" ? "lap1_manual" : "finish_manual", startNr },
    ]);
  }

  function confirmAndSetManualTime(startNr, type, offset) {
    const runner = participants.find((p) => p.startNr === startNr);
    if (!runner) {
      alert("Fant ikke deltaker.");
      return;
    }

    const label = type === "lap1" ? "R1" : "Mål";
    const ok = window.confirm(
      `Registrer ${label} manuelt?\n\nDeltaker: #${runner.startNr} ${runner.name}\nTid: ${fmtMs(offset)}`
    );
    if (!ok) return;

    setManualTimeForParticipant(startNr, type, offset);
  }

  function setLap1Manual(startNr) {
    const input = prompt("Sett R1 manuelt (sek / mm:ss / h:mm:ss)");
    const offset = parseTimeInput(input);
    if (offset == null) return;
    confirmAndSetManualTime(startNr, "lap1", offset);
  }

  function setFinishManual(startNr) {
    const input = prompt("Sett mål manuelt (sek / mm:ss / h:mm:ss)");
    const offset = parseTimeInput(input);
    if (offset == null) return;
    confirmAndSetManualTime(startNr, "finish", offset);
  }

  function submitManualEntry() {
    const startNr = Number(manualStartNr);
    const offset = parseTimeInput(manualTime);

    if (!Number.isFinite(startNr) || startNr <= 0) {
      alert("Skriv inn gyldig startnummer.");
      return;
    }

    if (offset == null) {
      alert("Skriv inn gyldig tid.");
      return;
    }

    confirmAndSetManualTime(startNr, manualType, offset);
    setManualStartNr("");
    setManualTime("");
  }

  function undoLast() {
    if (history.length === 0) return;

    const h = [...history];
    const last = h.pop();

    if (last.type === "skip") {
      setNextSlotIndex(last.prevSlotIndex);
      setHistory(h);
      return;
    }

    if (last.type === "start") {
      setParticipants((old) =>
        old.map((p) =>
          p.startNr === last.startNr
            ? {
                ...p,
                startOffsetMs: null,
                lap1OffsetMs: null,
                finishOffsetMs: null,
              }
            : p
        )
      );
      setNextSlotIndex(last.prevSlotIndex);
      setHistory(h);
      return;
    }

    if (last.type === "lap1" || last.type === "lap1_manual") {
      setParticipants((old) =>
        old.map((p) =>
          p.startNr === last.startNr ? { ...p, lap1OffsetMs: null } : p
        )
      );
      setHistory(h);
      return;
    }

    if (last.type === "finish" || last.type === "finish_manual") {
      setParticipants((old) =>
        old.map((p) =>
          p.startNr === last.startNr ? { ...p, finishOffsetMs: null } : p
        )
      );
      setHistory(h);
    }
  }

  function resetRaceOnly() {
    if (!window.confirm("Nullstill løp, men behold deltakere?")) return;

    setParticipants((old) =>
      old.map((p) => ({
        ...p,
        startOffsetMs: null,
        lap1OffsetMs: null,
        finishOffsetMs: null,
      }))
    );
    setRaceStarted(false);
    setT0(null);
    setTFinish(null);
    setNextSlotIndex(0);
    setHistory([]);
    setMode("fixed-auto");
    setAllowOverride(false);
    setView("registration");
    setShowFinished(false);
    setManualStartNr("");
    setManualTime("");
    setManualType("lap1");
    setNewNr(String(getNextAvailableStartNr(participants)));
    window.setTimeout(() => {
      startNrRef.current?.focus();
    }, 0);
  }

  function resetAll() {
    if (!window.confirm("Slett alle deltakere og nullstill alt?")) return;

    localStorage.removeItem(STORAGE_KEY);

    setParticipants([]);
    setRaceStarted(false);
    setT0(null);
    setTFinish(null);
    setNextSlotIndex(0);
    setHistory([]);
    setMode("fixed-auto");
    setMaxActive(MAX_ACTIVE_DEFAULT);
    setAllowOverride(false);
    setChildLimit(CHILD_LIMIT_DEFAULT);
    setView("registration");
    setNewNr("1");
    setNewName("");
    setNewAge("");
    setShowFinished(false);
    setManualStartNr("");
    setManualTime("");
    setManualType("lap1");
    window.setTimeout(() => {
      startNrRef.current?.focus();
    }, 0);
  }

  function loadTestdataReady() {
    const rows = makeRandomTestParticipants().map((p) => ({
      ...p,
      startOffsetMs: null,
      lap1OffsetMs: null,
      finishOffsetMs: null,
    }));

    setParticipants(rows);
    setRaceStarted(false);
    setT0(null);
    setTFinish(null);
    setNextSlotIndex(0);
    setHistory([]);
    setView("registration");
    setShowFinished(false);
    setNewNr(String(getNextAvailableStartNr(rows)));
  }

  function loadTestdataFinished() {
    const rows = makeRandomTestParticipants().map((p, i) => {
      const startOffsetMs = i * INTERVAL * 1000;
      const lap1Sec = 60 + Math.floor(Math.random() * 25);
      const lap2Sec = 60 + Math.floor(Math.random() * 25);
      const lap1OffsetMs = startOffsetMs + lap1Sec * 1000;
      const finishOffsetMs = lap1OffsetMs + lap2Sec * 1000;

      return {
        ...p,
        startOffsetMs,
        lap1OffsetMs,
        finishOffsetMs,
      };
    });

    const fakeT0 = Date.now() - (rows.length * INTERVAL * 1000 + 30000);
    const maxFinishOffset = Math.max(...rows.map((p) => p.finishOffsetMs ?? 0));
    const fakeTFinish = fakeT0 + maxFinishOffset;

    setParticipants(rows);
    setRaceStarted(true);
    setT0(fakeT0);
    setTFinish(fakeTFinish);
    setNextSlotIndex(rows.length);
    setHistory([]);
    setView("results");
    setNewNr(String(getNextAvailableStartNr(rows)));
  }

  const kidsResults = useMemo(() => {
    const rows = participants
      .filter((p) => isChild(p))
      .map((p) => ({ p, ...calcTimes(p) }));

    rows.sort((a, b) => {
      const aAge = a.p.age ?? 999;
      const bAge = b.p.age ?? 999;

      if (aAge !== bAge) return aAge - bAge;
      return a.p.startNr - b.p.startNr;
    });

    return rows;
  }, [participants, childLimit]);

  const openResults = useMemo(() => {
    const rows = participants
      .filter((p) => !isChild(p))
      .map((p) => ({ p, ...calcTimes(p) }));

    rows.sort((a, b) => {
      if (a.finished !== b.finished) return a.finished ? -1 : 1;

      if (a.idealDiffSec == null && b.idealDiffSec == null) {
        return a.p.startNr - b.p.startNr;
      }
      if (a.idealDiffSec == null) return 1;
      if (b.idealDiffSec == null) return -1;

      if (a.idealDiffSec !== b.idealDiffSec) {
        return a.idealDiffSec - b.idealDiffSec;
      }

      return a.p.startNr - b.p.startNr;
    });

    let placeCounter = 0;
    let lastDiff = null;
    let lastPlace = null;

    return rows.map((r, index) => {
      if (!r.finished || r.idealDiffSec == null) {
        return { ...r, place: null };
      }

      if (lastDiff === r.idealDiffSec) {
        return { ...r, place: lastPlace };
      }

      placeCounter = index + 1;
      lastDiff = r.idealDiffSec;
      lastPlace = placeCounter;

      return { ...r, place: placeCounter };
    });
  }, [participants, childLimit]);

  return (
    <div style={pageStyle}>
      <h1 style={{ marginBottom: 10 }}>🏁 Påskeskirenn</h1>

      <div style={clockBoxStyle}>
        {t0 != null ? fmtMs(raceOffsetMs) : "-"}
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        <button onClick={() => setView("registration")} style={tabButtonStyle(view === "registration")}>
          Registrering
        </button>
        <button onClick={() => setView("secretariat")} style={tabButtonStyle(view === "secretariat")}>
          Sekretariat
        </button>
        <button onClick={() => setView("results")} style={tabButtonStyle(view === "results")}>
          Resultatliste
        </button>
      </div>

      {view === "registration" && (
        <>
          <h2>Registrering</h2>

          <div
            style={{
              ...cardStyle,
              marginBottom: 12,
              fontSize: 14,
              lineHeight: 1.4,
              color: colors.textMuted,
            }}
          >
            Denne appen brukes til idealtidsrenn på bane. Målet er å gå i samme tempo på første og andre runde.
          </div>

          <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
            <div>
              <label style={labelStyle}>Startnummer</label>
              <input
                ref={startNrRef}
                value={newNr}
                onChange={(e) => setNewNr(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Navn</label>
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Alder (valgfritt)</label>
              <input
                value={newAge}
                onChange={(e) => setNewAge(e.target.value)}
                style={inputStyle}
              />
            </div>

            <button onClick={addParticipant} style={bigButtonStyle}>
              Legg til deltaker
            </button>
          </div>

          <div style={{ display: "grid", gap: 8, marginBottom: 16 }}>
            <button onClick={startRace} style={bigGreenButtonStyle}>
              Start renn
            </button>
            <button onClick={resetRaceOnly} style={smallButtonStyle}>
              Nullstill løp
            </button>
            <button onClick={resetAll} style={dangerButtonStyle}>
              Slett alle deltakere
            </button>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={labelStyle}>Barn under</label>
            <input
              type="number"
              value={childLimit}
              onChange={(e) =>
                setChildLimit(
                  e.target.value === ""
                    ? CHILD_LIMIT_DEFAULT
                    : Number(e.target.value)
                )
              }
              style={{ ...inputStyle, width: 90 }}
            />
          </div>

          <h3>Deltakere</h3>
          {participants.length === 0 ? (
            <p>Ingen deltakere ennå.</p>
          ) : (
            <div style={{ display: "grid", gap: 8, marginBottom: 18 }}>
              {participants
                .slice()
                .sort((a, b) => a.startNr - b.startNr)
                .map((p) => {
                  const t = calcTimes(p);

                  return (
                    <div key={p.startNr} style={cardStyle}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 10,
                          flexWrap: "wrap",
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700 }}>
                            #{p.startNr} {p.name}
                            <span style={pillStyle(isChild(p) ? "child" : "open")}>
                              {isChild(p) ? "Barn" : "Åpen klasse"}
                            </span>
                          </div>
                          <div style={{ fontSize: 14, color: colors.textMuted }}>
                            {p.age != null ? `${p.age} år` : "Alder ikke fylt inn"}
                          </div>
                          <div style={{ fontSize: 13, marginTop: 6, color: colors.textMuted }}>
                            Start: {p.startOffsetMs != null ? fmtMs(p.startOffsetMs) : "-"} | Diff:{" "}
                            {t.idealDiffSec != null ? `${t.idealDiffSec}s` : "-"}
                          </div>
                        </div>

                        {!raceStarted && (
                          <button
                            onClick={() => removeParticipant(p.startNr)}
                            style={smallButtonStyle}
                          >
                            Slett
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          <div style={mutedCardStyle}>
            <div style={{ marginBottom: 8, fontWeight: 700 }}>
              Test av appen
            </div>
            <div style={{ marginBottom: 10 }}>
              Disse knappene er kun for testing og demo.
            </div>
            <div style={{ display: "grid", gap: 8 }}>
              <button onClick={loadTestdataReady} style={smallButtonStyle}>
                Testdata klar til start
              </button>
              <button onClick={loadTestdataFinished} style={smallButtonStyle}>
                Testdata ferdige resultater
              </button>
            </div>
          </div>
        </>
      )}

      {view === "secretariat" && (
        <>
          <h2>Sekretariat</h2>

          <div
            style={{
              ...cardStyle,
              padding: 10,
              marginBottom: 10,
            }}
          >
            <div style={{ marginBottom: 8 }}>
              <strong>Neste deltaker:</strong>{" "}
              {nextToStart ? `#${nextToStart.startNr} ${nextToStart.name}` : "Ingen"}
            </div>

            <div style={{ marginBottom: 8 }}>
              <strong>Neste start:</strong>{" "}
              {mode === "manual"
                ? "Manuell"
                : t0 == null
                ? `S1 (${fmtMs(INTERVAL * 1000)})`
                : `${fmtMs(nextAutoSlotOffsetMs)}`}
            </div>

            <div style={{ marginBottom: 8 }}>
              <strong>Aktive:</strong> {activeCount} / {maxActive}
            </div>

            <div style={{ display: "grid", gap: 8 }}>
              <button
                onClick={() => withActionLock(startNext)}
                disabled={actionLock || !nextToStart || (!allowOverride && activeCount >= maxActive)}
                style={bigGreenButtonStyle}
              >
                START NESTE
              </button>

              <button
                onClick={() => withActionLock(skipSlot)}
                style={bigButtonStyle}
                disabled={actionLock || !nextToStart || mode === "manual"}
              >
                Hopp over 1 min
              </button>

              <button
                onClick={undoLast}
                style={smallButtonStyle}
                disabled={history.length === 0}
              >
                Angre siste
              </button>
            </div>
          </div>

          <div style={{ ...cardStyle, marginBottom: 12 }}>
            <div style={{ marginBottom: 8 }}>
              <label style={{ display: "block", marginBottom: 6 }}>
                <input
                  type="radio"
                  checked={mode === "fixed-auto"}
                  onChange={() => setMode("fixed-auto")}
                />{" "}
                Fast 1 min auto
              </label>

              <label style={{ display: "block" }}>
                <input
                  type="radio"
                  checked={mode === "manual"}
                  onChange={() => setMode("manual")}
                />{" "}
                Manuell start
              </label>
            </div>

            <div style={{ marginBottom: 8 }}>
              <label style={labelStyle}>Maks aktive</label>
              <input
                type="number"
                value={maxActive}
                onChange={(e) =>
                  setMaxActive(
                    Math.max(1, Number(e.target.value) || MAX_ACTIVE_DEFAULT)
                  )
                }
                style={{ ...inputStyle, width: 90 }}
              />
            </div>

            <label>
              <input
                type="checkbox"
                checked={allowOverride}
                onChange={(e) => setAllowOverride(e.target.checked)}
              />{" "}
              Tillat override
            </label>
          </div>

          <div style={{ ...cardStyle, marginBottom: 12 }}>
            <h3 style={{ marginTop: 0 }}>Manuell registrering</h3>
            <div style={{ display: "grid", gap: 8 }}>
              <input
                placeholder="Startnr"
                value={manualStartNr}
                onChange={(e) => setManualStartNr(e.target.value)}
                style={inputStyle}
              />
              <select
                value={manualType}
                onChange={(e) => setManualType(e.target.value)}
                style={selectStyle}
              >
                <option value="lap1">R1</option>
                <option value="finish">Mål</option>
              </select>
              <input
                placeholder="Tid (sek / mm:ss / h:mm:ss)"
                value={manualTime}
                onChange={(e) => setManualTime(e.target.value)}
                style={inputStyle}
              />
              <button onClick={submitManualEntry} style={smallButtonStyle}>
                Lagre manuelt
              </button>
            </div>
          </div>

          <h3>Aktive i løypa</h3>
          {activeParticipants.length === 0 ? (
            <p>Ingen aktive løpere nå.</p>
          ) : (
            <div style={{ display: "grid", gap: 6, marginBottom: 16 }}>
              {activeParticipants
                .slice()
                .sort((a, b) => {
                  if ((a.startOffsetMs ?? 0) !== (b.startOffsetMs ?? 0)) {
                    return (a.startOffsetMs ?? 0) - (b.startOffsetMs ?? 0);
                  }
                  return a.startNr - b.startNr;
                })
                .map((p) => (
                  <div
                    key={p.startNr}
                    style={{
                      border: `1px solid ${colors.border}`,
                      borderRadius: 8,
                      padding: 8,
                      background: colors.cardBg,
                      color: colors.text,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                        marginBottom: 6,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 15,
                            fontWeight: 700,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          #{p.startNr} {p.name}
                        </div>

                        <div style={{ fontSize: 12, color: colors.textMuted }}>
                          {formatStartLabel(p)} | R1 {fmtMs(p.lap1OffsetMs)} | Mål {fmtMs(p.finishOffsetMs)}
                        </div>
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: 6,
                          flexShrink: 0,
                        }}
                      >
                        <button
                          onClick={() => withActionLock(() => recordLap1(p.startNr))}
                          disabled={actionLock || p.lap1OffsetMs != null}
                          style={
                            p.lap1OffsetMs == null
                              ? compactGoalButtonStyle
                              : compactActionButtonStyle
                          }
                        >
                          R1
                        </button>

                        <button
                          onClick={() => withActionLock(() => recordFinish(p.startNr))}
                          disabled={actionLock || p.lap1OffsetMs == null || p.finishOffsetMs != null}
                          style={
                            p.lap1OffsetMs != null && p.finishOffsetMs == null
                              ? compactGoalButtonStyle
                              : compactActionButtonStyle
                          }
                        >
                          Mål
                        </button>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button
                        onClick={() => setLap1Manual(p.startNr)}
                        style={compactManualButtonStyle}
                      >
                        R1 manuelt
                      </button>

                      <button
                        onClick={() => setFinishManual(p.startNr)}
                        style={compactManualButtonStyle}
                      >
                        Mål manuelt
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}

          <div style={{ marginBottom: 12 }}>
            <button
              onClick={() => setShowFinished((v) => !v)}
              style={smallButtonStyle}
            >
              {showFinished ? "Skjul ferdige" : "Vis ferdige"}
            </button>
          </div>

          {showFinished && (
            <>
              <h3>Ferdige</h3>
              {finishedParticipants.length === 0 ? (
                <p>Ingen ferdige ennå.</p>
              ) : (
                <div style={{ display: "grid", gap: 6 }}>
                  {finishedParticipants.map((r) => (
                    <div
                      key={r.p.startNr}
                      style={{
                        border: `1px solid ${colors.border}`,
                        borderRadius: 8,
                        padding: 8,
                        background: colors.cardBg,
                        color: colors.text,
                        fontSize: 14,
                      }}
                    >
                      <strong>
                        #{r.p.startNr} {r.p.name}
                      </strong>{" "}
                      | Diff {r.idealDiffSec != null ? `${r.idealDiffSec}s` : "-"}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          <div style={{ marginTop: 16, display: "grid", gap: 8 }}>
            <button onClick={resetRaceOnly} style={smallButtonStyle}>
              Nullstill løp
            </button>
            <button onClick={resetAll} style={dangerButtonStyle}>
              Slett alle deltakere
            </button>
          </div>
        </>
      )}

      {view === "results" && (
        <>
          <h2>Resultatliste</h2>

          <h3>Barn (yngste først - alle er vinnere)</h3>
          {kidsResults.length === 0 ? (
            <p>Ingen barn registrert under {childLimit} år.</p>
          ) : (
            <div style={{ display: "grid", gap: 6, marginBottom: 18 }}>
              {kidsResults.map((r) => (
                <div
                  key={r.p.startNr}
                  style={{
                    border: `1px solid ${colors.border}`,
                    borderRadius: 8,
                    padding: 8,
                    background: colors.cardBg,
                    color: colors.text,
                    fontSize: 14,
                  }}
                >
                  <strong>
                    #{r.p.startNr} {r.p.name}
                  </strong>{" "}
                  | {r.p.age ?? "-"} år | Diff{" "}
                  {r.idealDiffSec != null ? `${r.idealDiffSec}s` : "-"}
                </div>
              ))}
            </div>
          )}

          <h3>Åpen klasse</h3>
          {openResults.length === 0 ? (
            <p>Ingen deltakere i åpen klasse.</p>
          ) : (
            <div style={{ display: "grid", gap: 6 }}>
              {openResults.map((r) => (
                <div
                  key={r.p.startNr}
                  style={{
                    border: `1px solid ${colors.border}`,
                    borderRadius: 8,
                    padding: 8,
                    background: colors.cardBg,
                    color: colors.text,
                    fontSize: 14,
                  }}
                >
                  <strong>
                    {r.place != null ? `${r.place}. ` : ""}#{r.p.startNr} {r.p.name}
                  </strong>{" "}
                  | Diff {r.idealDiffSec != null ? `${r.idealDiffSec}s` : "-"}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}