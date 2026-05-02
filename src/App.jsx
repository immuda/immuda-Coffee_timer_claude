import { useState, useEffect, useRef } from "react";

const BREW_METHODS = [
  { id: "pourover", name: "Pour Over", ratio: 15, stages: [
    { label: "Bloom", duration: 45, water: 0.13, bloom: true },
    { label: "1st Pour", duration: 60, water: 0.30 },
    { label: "2nd Pour", duration: 60, water: 0.30 },
    { label: "Final Pour", duration: 60, water: 0.27 },
  ]},
  { id: "frenchpress", name: "French Press", ratio: 12, stages: [
    { label: "Bloom", duration: 30, water: 0.1, bloom: true },
    { label: "Add Remaining Water", duration: 30, water: 0.9 },
    { label: "Steep", duration: 210, water: 0 },
    { label: "Press & Pour", duration: 30, water: 0 },
  ]},
  { id: "espresso", name: "Espresso", ratio: 2, stages: [
    { label: "Pre-infuse", duration: 8, water: 0.3 },
    { label: "Extract", duration: 22, water: 0.7 },
  ]},
  { id: "aeropress", name: "AeroPress", ratio: 13, stages: [
    { label: "Add Coffee", duration: 10, water: 0 },
    { label: "Bloom", duration: 30, water: 0.15, bloom: true },
    { label: "Pour Remaining Water", duration: 30, water: 0.85 },
    { label: "Stir & Steep", duration: 60, water: 0 },
    { label: "Press", duration: 20, water: 0 },
  ]},
  { id: "coldbrew", name: "Cold Brew", ratio: 8, stages: [
    { label: "Mix Coffee & Water", duration: 60, water: 1 },
    { label: "Steep (12-24h)", duration: 60, water: 0 },
    { label: "Filter & Serve", duration: 30, water: 0 },
  ]},
];

function formatTime(s) {
  const m = Math.floor(s / 60).toString().padStart(2, "0");
  const sec = (s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

// ── AI Recipe Panel (AeroPress only) ─────────────────────────────────────────
function AeroRecipePanel({ grams, onApply, onClose, existingRecipe }) {
  const [panel, setPanel] = useState(existingRecipe ? "edit" : "input");
  const [aiText, setAiText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  // editStages: { label, duration (s), waterMl, bloom }
  const [editStages, setEditStages] = useState(
    existingRecipe
      ? existingRecipe.stages.map(s => ({ ...s, waterMl: Math.round(s.water * grams * existingRecipe.ratio) }))
      : []
  );
  const [editRatio, setEditRatio] = useState(existingRecipe?.ratio || 13);

  const totalWaterMl = grams * editRatio;
  const usedWaterMl = editStages.reduce((a, s) => a + (Number(s.waterMl) || 0), 0);

  async function parseRecipe() {
    if (!aiText.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: `You are a coffee recipe parser. The user will describe an AeroPress recipe in plain English. Extract it into structured JSON.
Return ONLY valid JSON, no markdown, no explanation.
Format:
{
  "ratio": <number, coffee-to-water ratio, e.g. 13>,
  "stages": [
    { "label": "<step name>", "duration": <seconds as integer>, "waterMl": <ml of water poured in this step, 0 if none>, "bloom": <true if this is a bloom/pre-wet step, else omit> }
  ]
}
Rules:
- duration must be in seconds (convert minutes if needed)
- waterMl is the actual ml of water added in that step (0 if no water is added)
- If no ratio is mentioned, default to 13
- Keep labels short (2-4 words)
- Always include a final "Press" stage with 0 waterMl and ~20s duration`,
          messages: [{ role: "user", content: `Parse this AeroPress recipe for ${grams}g of coffee:\n\n${aiText}` }],
        }),
      });
      const data = await res.json();
      const text = data.content?.find(b => b.type === "text")?.text || "";
      const clean = text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setEditRatio(parsed.ratio || 13);
      setEditStages(parsed.stages.map(s => ({
        label: s.label,
        duration: s.duration,
        waterMl: s.waterMl || 0,
        bloom: s.bloom || false,
      })));
      setPanel("edit");
    } catch (e) {
      setError("Couldn't parse the recipe. Try describing it more clearly.");
    } finally {
      setLoading(false);
    }
  }

  function updateStage(i, key, val) {
    setEditStages(prev => prev.map((s, idx) => idx === i ? { ...s, [key]: val } : s));
  }

  function addStage() {
    setEditStages(prev => [...prev, { label: "New Step", duration: 30, waterMl: 0, bloom: false }]);
  }

  function removeStage(i) {
    setEditStages(prev => prev.filter((_, idx) => idx !== i));
  }

  function applyRecipe() {
    const total = editStages.reduce((a, s) => a + (Number(s.waterMl) || 0), 0);
    const stages = editStages.map(s => ({
      label: s.label,
      duration: Number(s.duration),
      water: total > 0 ? (Number(s.waterMl) || 0) / total : 0,
      bloom: s.bloom || false,
    }));
    onApply({ ratio: Number(editRatio), stages });
  }

  const S = {
    label: { fontFamily: "'Lato', sans-serif", fontSize: "11px", color: "rgba(200,160,100,0.6)", letterSpacing: "0.13em", textTransform: "uppercase", display: "block", marginBottom: "8px" },
    input: { width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "10px", padding: "10px 12px", color: "#e8c99a", fontFamily: "'Lato', sans-serif", fontSize: "13px", outline: "none", boxSizing: "border-box", resize: "vertical" },
    smallInput: { background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px", padding: "6px 8px", color: "#e8c99a", fontFamily: "'Lato', sans-serif", fontSize: "12px", outline: "none", width: "100%", boxSizing: "border-box" },
  };

  return (
    <div style={{ marginBottom: "20px" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: "14px" }}>✍️</span>
          <span style={{ ...S.label, margin: 0 }}>My AeroPress Recipe</span>
        </div>
        <button onClick={onClose} style={{ background: "none", border: "none", color: "rgba(200,160,100,0.4)", fontSize: "16px", cursor: "pointer", padding: "2px 6px" }}>✕</button>
      </div>

      <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "14px", padding: "16px" }}>

        {/* Tab row */}
        <div style={{ display: "flex", gap: "6px", marginBottom: "16px" }}>
          {["input", "edit"].map(t => (
            <button key={t} onClick={() => setPanel(t)} style={{
              flex: 1, padding: "7px", borderRadius: "8px", border: "none",
              background: panel === t ? "rgba(200,130,60,0.25)" : "rgba(255,255,255,0.04)",
              color: panel === t ? "#e8c99a" : "rgba(200,160,100,0.4)",
              fontFamily: "'Lato', sans-serif", fontSize: "11px", letterSpacing: "0.1em",
              textTransform: "uppercase", cursor: "pointer", transition: "all 0.2s",
            }}>
              {t === "input" ? "✦ Describe" : "⊞ Edit Stages"}
            </button>
          ))}
        </div>

        {/* Describe panel */}
        {panel === "input" && (
          <div>
            <label style={S.label}>Describe your recipe in plain English</label>
            <textarea
              value={aiText}
              onChange={e => setAiText(e.target.value)}
              placeholder={"e.g. Inverted method: bloom 40ml for 30s, then add 180ml and stir, steep 1 min, flip and press for 30s"}
              rows={4}
              style={{ ...S.input, marginBottom: "10px" }}
            />
            {error && <div style={{ color: "#e88080", fontFamily: "'Lato'", fontSize: "12px", marginBottom: "10px" }}>{error}</div>}
            <button
              onClick={parseRecipe}
              disabled={loading || !aiText.trim()}
              style={{
                width: "100%", padding: "11px", borderRadius: "10px", border: "none",
                background: loading || !aiText.trim() ? "rgba(200,130,60,0.15)" : "linear-gradient(135deg,#7a5c2a,#c8823c)",
                color: loading || !aiText.trim() ? "rgba(200,160,100,0.4)" : "#fff",
                fontFamily: "'Lato', sans-serif", fontSize: "12px", letterSpacing: "0.12em",
                textTransform: "uppercase", cursor: loading || !aiText.trim() ? "default" : "pointer",
                transition: "all 0.2s",
              }}
            >
              {loading ? "Parsing…" : "✦ Parse Recipe with AI"}
            </button>
          </div>
        )}

        {/* Edit stages panel */}
        {panel === "edit" && (
          <div>
            {/* Ratio row */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px", padding: "10px 12px", background: "rgba(200,130,60,0.07)", borderRadius: "10px" }}>
              <span style={{ fontFamily: "'Lato'", fontSize: "12px", color: "rgba(200,160,100,0.6)", flex: 1 }}>Coffee : Water ratio</span>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ fontFamily: "'Lato'", fontSize: "12px", color: "rgba(200,160,100,0.5)" }}>1 :</span>
                <input
                  type="number" min="1" max="30" value={editRatio}
                  onChange={e => setEditRatio(e.target.value)}
                  style={{ ...S.smallInput, width: "50px", textAlign: "center" }}
                />
              </div>
              <span style={{ fontFamily: "'Lato'", fontSize: "11px", color: "#c8823c" }}>{totalWaterMl}ml</span>
            </div>

            {/* Stage rows */}
            <div style={{ marginBottom: "10px" }}>
              {editStages.length === 0 && (
                <div style={{ textAlign: "center", color: "rgba(200,160,100,0.3)", fontFamily: "'Lato'", fontSize: "12px", padding: "16px 0" }}>
                  No stages yet — describe a recipe or add manually
                </div>
              )}
              {editStages.map((s, i) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 60px 60px 28px", gap: "6px", alignItems: "center", marginBottom: "7px" }}>
                  <input
                    value={s.label}
                    onChange={e => updateStage(i, "label", e.target.value)}
                    style={S.smallInput}
                    placeholder="Step name"
                  />
                  <div style={{ position: "relative" }}>
                    <input
                      type="number" min="1" value={s.duration}
                      onChange={e => updateStage(i, "duration", e.target.value)}
                      style={S.smallInput}
                      placeholder="sec"
                    />
                    <span style={{ position: "absolute", right: "5px", top: "50%", transform: "translateY(-50%)", fontSize: "9px", color: "rgba(200,160,100,0.35)", pointerEvents: "none" }}>s</span>
                  </div>
                  <div style={{ position: "relative" }}>
                    <input
                      type="number" min="0" value={s.waterMl}
                      onChange={e => updateStage(i, "waterMl", e.target.value)}
                      style={S.smallInput}
                      placeholder="ml"
                    />
                    <span style={{ position: "absolute", right: "4px", top: "50%", transform: "translateY(-50%)", fontSize: "9px", color: "rgba(107,163,214,0.5)", pointerEvents: "none" }}>ml</span>
                  </div>
                  <button onClick={() => removeStage(i)} style={{ background: "none", border: "1px solid rgba(255,100,100,0.2)", borderRadius: "6px", color: "rgba(255,120,120,0.5)", cursor: "pointer", fontSize: "13px", height: "30px", display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
                </div>
              ))}
            </div>

            {/* Column labels */}
            {editStages.length > 0 && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 60px 60px 28px", gap: "6px", marginBottom: "10px" }}>
                {["Step", "Duration", "Water", ""].map((h, i) => (
                  <span key={i} style={{ fontFamily: "'Lato'", fontSize: "9px", color: "rgba(200,160,100,0.3)", letterSpacing: "0.1em", textTransform: "uppercase", textAlign: i > 0 ? "center" : "left" }}>{h}</span>
                ))}
              </div>
            )}

            {/* Water usage bar */}
            {editStages.length > 0 && totalWaterMl > 0 && (
              <div style={{ marginBottom: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span style={{ fontFamily: "'Lato'", fontSize: "10px", color: "rgba(200,160,100,0.4)" }}>Water allocated</span>
                  <span style={{ fontFamily: "'Lato'", fontSize: "10px", color: usedWaterMl > totalWaterMl ? "#e88080" : "#7ecfa3" }}>
                    {usedWaterMl}ml / {totalWaterMl}ml
                  </span>
                </div>
                <div style={{ height: "4px", background: "rgba(255,255,255,0.06)", borderRadius: "4px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${Math.min(100, (usedWaterMl / totalWaterMl) * 100)}%`, background: usedWaterMl > totalWaterMl ? "#e88080" : "linear-gradient(90deg,#6ba3d6,#7ecfa3)", borderRadius: "4px", transition: "width 0.3s" }} />
                </div>
              </div>
            )}

            <button
              onClick={addStage}
              style={{ width: "100%", padding: "8px", borderRadius: "8px", border: "1px dashed rgba(255,255,255,0.12)", background: "transparent", color: "rgba(200,160,100,0.4)", fontFamily: "'Lato', sans-serif", fontSize: "11px", cursor: "pointer", marginBottom: "10px", letterSpacing: "0.08em" }}
            >
              + Add Stage
            </button>

            <button
              onClick={applyRecipe}
              disabled={editStages.length === 0}
              style={{
                width: "100%", padding: "11px", borderRadius: "10px", border: "none",
                background: editStages.length === 0 ? "rgba(200,130,60,0.1)" : "linear-gradient(135deg,#2a5c3a,#3ca86c)",
                color: editStages.length === 0 ? "rgba(200,160,100,0.3)" : "#fff",
                fontFamily: "'Lato', sans-serif", fontSize: "12px", letterSpacing: "0.12em",
                textTransform: "uppercase", cursor: editStages.length === 0 ? "default" : "pointer",
                transition: "all 0.2s",
              }}
            >
              ✓ Use This Recipe
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Audio beeps via Web Audio API ─────────────────────────────────────────────
function beep(type = "stage") {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const configs = {
      start:   [{ freq: 520, dur: 0.12, t: 0 }, { freq: 660, dur: 0.14, t: 0.14 }],
      stage:   [{ freq: 880, dur: 0.10, t: 0 }, { freq: 880, dur: 0.10, t: 0.15 }, { freq: 1100, dur: 0.15, t: 0.30 }],
      warning: [{ freq: 660, dur: 0.08, t: 0 }, { freq: 660, dur: 0.08, t: 0.10 }],
      done:    [{ freq: 523, dur: 0.15, t: 0 }, { freq: 659, dur: 0.15, t: 0.18 }, { freq: 784, dur: 0.25, t: 0.36 }],
    };
    (configs[type] || configs.stage).forEach(({ freq, dur, t }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, ctx.currentTime + t);
      gain.gain.linearRampToValueAtTime(0.35, ctx.currentTime + t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + dur);
      osc.start(ctx.currentTime + t);
      osc.stop(ctx.currentTime + t + dur + 0.05);
    });
  } catch (e) { /* silently ignore if audio unavailable */ }
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function CoffeeTimer() {
  const [grams, setGrams] = useState(20);
  const [method, setMethod] = useState(BREW_METHODS[0]);
  const [bloomEnabled, setBloomEnabled] = useState(true);
  const [ratioOverride, setRatioOverride] = useState(null); // null = use method default
  const [editingRatio, setEditingRatio] = useState(false);
  const [ratioInput, setRatioInput] = useState("");
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [stageIdx, setStageIdx] = useState(0);
  const [stageElapsed, setStageElapsed] = useState(0);
  const [done, setDone] = useState(false);
  const intervalRef = useRef(null);

  // AeroPress custom recipe
  const [soundEnabled, setSoundEnabled] = useState(true);
  const prevStageIdxRef = useRef(-1);

  // AeroPress custom recipe
  const [showRecipePanel, setShowRecipePanel] = useState(false);
  const [customRecipe, setCustomRecipe] = useState(null); // { ratio, stages[] }

  const isAeroPress = method.id === "aeropress";
  const effectiveRatio = ratioOverride ?? (isAeroPress && customRecipe ? customRecipe.ratio : method.ratio);
  const activeMethod = isAeroPress && customRecipe
    ? { ...method, ratio: effectiveRatio, stages: customRecipe.stages }
    : { ...method, ratio: effectiveRatio };
  const water = grams * activeMethod.ratio;
  const methodHasBloom = activeMethod.stages.some(s => s.bloom);

  const activeStages = (() => {
    if (bloomEnabled || !methodHasBloom) return activeMethod.stages;
    let carry = 0;
    const result = [];
    for (const s of activeMethod.stages) {
      if (s.bloom) { carry += s.water; }
      else if (carry > 0 && s.water > 0) { result.push({ ...s, water: s.water + carry }); carry = 0; }
      else { result.push(s); }
    }
    return result;
  })();

  const totalTime = activeStages.reduce((a, s) => a + s.duration, 0);

  const getStageAt = (totalElapsed) => {
    let acc = 0;
    for (let i = 0; i < activeStages.length; i++) {
      acc += activeStages[i].duration;
      if (totalElapsed < acc) return { idx: i, stageElapsed: totalElapsed - (acc - activeStages[i].duration) };
    }
    return { idx: activeStages.length - 1, stageElapsed: activeStages[activeStages.length - 1].duration };
  };

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setElapsed(prev => {
          const next = prev + 1;
          if (next >= totalTime) {
            clearInterval(intervalRef.current);
            setRunning(false);
            setDone(true);
            if (soundEnabled) beep("done");
            return totalTime;
          }
          const { idx, stageElapsed: se } = getStageAt(next);
          // Beep when stage changes
          if (idx !== prevStageIdxRef.current) {
            prevStageIdxRef.current = idx;
            if (soundEnabled) beep("stage");
          }
          // Warning beep 3 s before a stage ends
          const stageTimeLeft = activeStages[idx].duration - se;
          if (stageTimeLeft === 3 && soundEnabled) beep("warning");
          setStageIdx(idx); setStageElapsed(se);
          return next;
        });
      }, 1000);
    } else { clearInterval(intervalRef.current); }
    return () => clearInterval(intervalRef.current);
  }, [running, totalTime, soundEnabled]);

  const reset = () => { setRunning(false); setElapsed(0); setStageIdx(0); setStageElapsed(0); setDone(false); prevStageIdxRef.current = -1; };
  const handleMethodChange = (m) => { setMethod(m); reset(); setCustomRecipe(null); setShowRecipePanel(false); setRatioOverride(null); setEditingRatio(false); };
  const handleBloomToggle = () => { setBloomEnabled(b => !b); reset(); };
  const handleApplyRecipe = (recipe) => { setCustomRecipe(recipe); setShowRecipePanel(false); reset(); };
  const handleResetRecipe = () => { setCustomRecipe(null); reset(); };

  const currentStage = activeStages[stageIdx];
  const stageProgress = currentStage ? (stageElapsed / currentStage.duration) * 100 : 0;
  const totalProgress = (elapsed / totalTime) * 100;
  const waterPoured = activeStages.slice(0, stageIdx).reduce((a, s) => a + s.water * water, 0)
    + (currentStage ? currentStage.water * water * (stageElapsed / currentStage.duration) : 0);
  const bloomWaterMl = activeMethod.stages.find(s => s.bloom)?.water * water || 0;

  return (
    <div style={{ minHeight: "100vh", background: "#1a0e08", backgroundImage: "radial-gradient(ellipse at 20% 20%, rgba(101,55,20,0.3) 0%, transparent 50%), radial-gradient(ellipse at 80% 80%, rgba(60,30,10,0.4) 0%, transparent 50%)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px 16px" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700;900&family=Lato:wght@300;400&display=swap');
        @keyframes pulse-ring { 0% { box-shadow: 0 0 0 0 rgba(200,130,60,0.4); } 70% { box-shadow: 0 0 0 16px rgba(200,130,60,0); } 100% { box-shadow: 0 0 0 0 rgba(200,130,60,0); } }
        @keyframes bloom-breathe { 0%,100% { box-shadow: 0 0 0 0 rgba(107,163,214,0.25); } 50% { box-shadow: 0 0 14px 3px rgba(107,163,214,0.15); } }
        @keyframes slide-in { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
        .method-btn:hover { background: rgba(200,130,60,0.15) !important; }
        input[type=range] { -webkit-appearance: none; width: 100%; height: 4px; border-radius: 4px; background: rgba(255,255,255,0.1); outline: none; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 20px; height: 20px; border-radius: 50%; background: #c8823c; cursor: pointer; box-shadow: 0 0 8px rgba(200,130,60,0.6); }
        input[type=number]::-webkit-inner-spin-button { opacity: 0.3; }
        textarea::placeholder, input::placeholder { color: rgba(200,160,100,0.25) !important; }
      `}</style>

      <div style={{ textAlign: "center", marginBottom: "32px" }}>
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(28px,6vw,42px)", fontWeight: 900, color: "#e8c99a", letterSpacing: "0.06em", margin: 0, textShadow: "0 2px 20px rgba(200,130,60,0.3)" }}>
          The Brew Timer
        </h1>
        <p style={{ color: "rgba(200,160,100,0.6)", fontFamily: "'Lato', sans-serif", fontWeight: 300, fontSize: "13px", marginTop: "6px", letterSpacing: "0.12em", textTransform: "uppercase" }}>
          Precision brewing, every cup
        </p>
      </div>

      <div style={{ width: "100%", maxWidth: "420px", background: "rgba(40,20,8,0.85)", border: "1px solid rgba(200,130,60,0.2)", borderRadius: "20px", padding: "28px 24px", backdropFilter: "blur(10px)", boxShadow: "0 24px 80px rgba(0,0,0,0.6)" }}>

        {/* Brew Method */}
        <div style={{ marginBottom: "20px" }}>
          <label style={{ color: "rgba(200,160,100,0.7)", fontFamily: "'Lato'", fontSize: "11px", letterSpacing: "0.15em", textTransform: "uppercase", display: "block", marginBottom: "10px" }}>Brew Method</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {BREW_METHODS.map(m => (
              <button key={m.id} className="method-btn" onClick={() => handleMethodChange(m)} style={{
                padding: "7px 14px", borderRadius: "20px",
                border: `1px solid ${method.id === m.id ? "rgba(200,130,60,0.8)" : "rgba(255,255,255,0.1)"}`,
                background: method.id === m.id ? "rgba(200,130,60,0.2)" : "transparent",
                color: method.id === m.id ? "#e8c99a" : "rgba(200,160,100,0.5)",
                fontSize: "12px", fontFamily: "'Lato', sans-serif", cursor: "pointer", transition: "all 0.2s", letterSpacing: "0.04em",
              }}>{m.name}</button>
            ))}
          </div>
        </div>

        {/* AeroPress Recipe Section */}
        {isAeroPress && (
          <div style={{ marginBottom: "20px", animation: "slide-in 0.3s ease" }}>
            {!showRecipePanel ? (
              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                {customRecipe ? (
                  // Active custom recipe badge
                  <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", borderRadius: "12px", background: "rgba(60,168,108,0.1)", border: "1px solid rgba(60,168,108,0.3)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ fontSize: "14px" }}>✍️</span>
                      <div>
                        <div style={{ fontFamily: "'Lato'", fontSize: "12px", color: "#7ecfa3" }}>Custom Recipe Active</div>
                        <div style={{ fontFamily: "'Lato'", fontSize: "10px", color: "rgba(126,207,163,0.5)", marginTop: "1px" }}>{customRecipe.stages.length} stages · 1:{customRecipe.ratio} ratio</div>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button onClick={() => setShowRecipePanel(true)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "7px", color: "rgba(200,160,100,0.6)", fontSize: "11px", cursor: "pointer", padding: "4px 8px", fontFamily: "'Lato'" }}>Edit</button>
                      <button onClick={handleResetRecipe} style={{ background: "rgba(255,100,100,0.06)", border: "1px solid rgba(255,100,100,0.15)", borderRadius: "7px", color: "rgba(255,130,130,0.5)", fontSize: "11px", cursor: "pointer", padding: "4px 8px", fontFamily: "'Lato'" }}>Reset</button>
                    </div>
                  </div>
                ) : (
                  // Prompt to add recipe
                  <button
                    onClick={() => setShowRecipePanel(true)}
                    style={{
                      flex: 1, display: "flex", alignItems: "center", gap: "10px",
                      padding: "11px 14px", borderRadius: "12px",
                      border: "1px dashed rgba(200,130,60,0.3)",
                      background: "rgba(200,130,60,0.04)",
                      cursor: "pointer", transition: "all 0.2s",
                    }}
                  >
                    <span style={{ fontSize: "16px" }}>✍️</span>
                    <div style={{ textAlign: "left" }}>
                      <div style={{ fontFamily: "'Lato', sans-serif", fontSize: "12px", color: "rgba(200,160,100,0.6)" }}>Add My AeroPress Recipe</div>
                      <div style={{ fontFamily: "'Lato', sans-serif", fontSize: "10px", color: "rgba(200,160,100,0.3)", marginTop: "2px" }}>Describe it in plain text — AI will parse it</div>
                    </div>
                    <span style={{ marginLeft: "auto", color: "rgba(200,130,60,0.4)", fontSize: "14px" }}>›</span>
                  </button>
                )}
              </div>
            ) : (
              <AeroRecipePanel
                grams={grams}
                existingRecipe={customRecipe}
                onApply={handleApplyRecipe}
                onClose={() => setShowRecipePanel(false)}
              />
            )}
          </div>
        )}

        {/* Bloom Toggle */}
        {methodHasBloom && !showRecipePanel && (
          <div style={{ marginBottom: "20px" }}>
            <label style={{ color: "rgba(200,160,100,0.7)", fontFamily: "'Lato'", fontSize: "11px", letterSpacing: "0.15em", textTransform: "uppercase", display: "block", marginBottom: "10px" }}>Optional Step</label>
            <button onClick={handleBloomToggle} style={{
              width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "14px 16px", borderRadius: "13px",
              border: `1px solid ${bloomEnabled ? "rgba(107,163,214,0.45)" : "rgba(255,255,255,0.08)"}`,
              background: bloomEnabled ? "rgba(107,163,214,0.07)" : "rgba(255,255,255,0.02)",
              cursor: "pointer", transition: "all 0.25s",
              animation: bloomEnabled ? "bloom-breathe 3s ease-in-out infinite" : "none",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div style={{ width: "36px", height: "36px", borderRadius: "10px", flexShrink: 0, background: bloomEnabled ? "rgba(107,163,214,0.15)" : "rgba(255,255,255,0.05)", border: `1px solid ${bloomEnabled ? "rgba(107,163,214,0.3)" : "rgba(255,255,255,0.08)"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px", transition: "all 0.25s" }}>
                  {bloomEnabled ? "🌸" : "🌾"}
                </div>
                <div style={{ textAlign: "left" }}>
                  <div style={{ fontFamily: "'Lato', sans-serif", fontSize: "13px", color: bloomEnabled ? "#a8cfe8" : "rgba(200,160,100,0.45)", transition: "color 0.25s" }}>Bloom / Pre-wet</div>
                  <div style={{ fontFamily: "'Lato', sans-serif", fontSize: "11px", color: bloomEnabled ? "rgba(168,207,232,0.5)" : "rgba(200,160,100,0.25)", transition: "color 0.25s", marginTop: "2px" }}>
                    {bloomEnabled ? `${Math.round(bloomWaterMl)}ml · degasses CO₂ for even extraction` : "Skipped — water folded into first pour"}
                  </div>
                </div>
              </div>
              <div style={{ width: "42px", height: "24px", borderRadius: "12px", background: bloomEnabled ? "#6ba3d6" : "rgba(255,255,255,0.1)", position: "relative", flexShrink: 0, transition: "background 0.25s" }}>
                <div style={{ position: "absolute", top: "4px", left: bloomEnabled ? "22px" : "4px", width: "16px", height: "16px", borderRadius: "50%", background: "#fff", transition: "left 0.25s", boxShadow: "0 1px 4px rgba(0,0,0,0.3)" }} />
              </div>
            </button>
          </div>
        )}

        {/* Coffee Grams */}
        {!showRecipePanel && (
          <>
            <div style={{ marginBottom: "28px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "12px" }}>
                <label style={{ color: "rgba(200,160,100,0.7)", fontFamily: "'Lato'", fontSize: "11px", letterSpacing: "0.15em", textTransform: "uppercase" }}>Coffee</label>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <button onClick={() => setGrams(g => Math.max(5, g - 1))} style={{ width: "28px", height: "28px", borderRadius: "50%", border: "1px solid rgba(200,130,60,0.4)", background: "transparent", color: "#c8823c", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>−</button>
                  <span style={{ fontFamily: "'Playfair Display'", fontSize: "28px", fontWeight: 700, color: "#e8c99a", minWidth: "64px", textAlign: "center" }}>
                    {grams}<span style={{ fontSize: "14px", fontWeight: 400, color: "rgba(200,160,100,0.6)", marginLeft: "3px" }}>g</span>
                  </span>
                  <button onClick={() => setGrams(g => Math.min(100, g + 1))} style={{ width: "28px", height: "28px", borderRadius: "50%", border: "1px solid rgba(200,130,60,0.4)", background: "transparent", color: "#c8823c", fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>+</button>
                </div>
              </div>
              <input type="range" min={5} max={100} value={grams} onChange={e => setGrams(+e.target.value)} />
            </div>

            {/* Water Suggestion */}
            <div style={{ background: "rgba(200,130,60,0.08)", border: "1px solid rgba(200,130,60,0.25)", borderRadius: "14px", padding: "18px 20px", marginBottom: "28px", position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", right: "16px", top: "50%", transform: "translateY(-50%)", fontSize: "48px", opacity: 0.06 }}>💧</div>

              {/* Ratio row */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                <span style={{ fontFamily: "'Lato'", fontSize: "11px", color: "rgba(200,160,100,0.55)", letterSpacing: "0.15em", textTransform: "uppercase" }}>Water Needed</span>
                {/* Editable ratio pill */}
                <div
                  style={{ display: "flex", alignItems: "center", gap: "5px", padding: "4px 10px", borderRadius: "20px", border: `1px solid ${editingRatio ? "rgba(200,130,60,0.6)" : "rgba(200,130,60,0.25)"}`, background: editingRatio ? "rgba(200,130,60,0.12)" : "rgba(200,130,60,0.06)", cursor: "pointer", transition: "all 0.2s" }}
                  onClick={() => { if (!editingRatio) { setRatioInput(String(effectiveRatio)); setEditingRatio(true); } }}
                  title="Click to edit ratio"
                >
                  <span style={{ fontFamily: "'Lato'", fontSize: "11px", color: "rgba(200,160,100,0.5)" }}>1 :</span>
                  {editingRatio ? (
                    <input
                      autoFocus
                      type="number"
                      min="1" max="30"
                      value={ratioInput}
                      onChange={e => setRatioInput(e.target.value)}
                      onBlur={() => {
                        const v = parseFloat(ratioInput);
                        if (!isNaN(v) && v >= 1 && v <= 30) setRatioOverride(v);
                        setEditingRatio(false);
                      }}
                      onKeyDown={e => {
                        if (e.key === "Enter") e.target.blur();
                        if (e.key === "Escape") { setEditingRatio(false); }
                      }}
                      style={{ width: "36px", background: "transparent", border: "none", outline: "none", color: "#e8c99a", fontFamily: "'Lato'", fontSize: "13px", fontWeight: 600, textAlign: "center", padding: 0 }}
                      onClick={e => e.stopPropagation()}
                    />
                  ) : (
                    <span style={{ fontFamily: "'Lato'", fontSize: "13px", fontWeight: 600, color: "#e8c99a" }}>{effectiveRatio}</span>
                  )}
                  {ratioOverride !== null && !editingRatio && (
                    <button
                      onClick={e => { e.stopPropagation(); setRatioOverride(null); }}
                      title="Reset to default"
                      style={{ background: "none", border: "none", color: "rgba(200,160,100,0.4)", fontSize: "11px", cursor: "pointer", padding: "0 0 0 2px", lineHeight: 1 }}
                    >✕</button>
                  )}
                  {!editingRatio && (
                    <span style={{ fontSize: "10px", color: "rgba(200,130,60,0.5)" }}>✎</span>
                  )}
                </div>
              </div>

              {/* Water amount */}
              <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
                <span style={{ fontFamily: "'Playfair Display'", fontSize: "48px", fontWeight: 900, color: "#c8823c", lineHeight: 1 }}>{water}</span>
                <span style={{ color: "rgba(200,160,100,0.7)", fontFamily: "'Lato'", fontSize: "18px" }}>ml</span>
                {ratioOverride !== null && (
                  <span style={{ fontFamily: "'Lato'", fontSize: "10px", color: "#c8823c", padding: "2px 7px", borderRadius: "10px", border: "1px solid rgba(200,130,60,0.3)", background: "rgba(200,130,60,0.1)", marginLeft: "4px" }}>custom</span>
                )}
              </div>

              {running && (
                <div style={{ marginTop: "10px", paddingTop: "10px", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                  <div style={{ fontFamily: "'Lato'", fontSize: "11px", color: "rgba(200,160,100,0.5)", marginBottom: "4px" }}>Poured so far</div>
                  <div style={{ fontFamily: "'Playfair Display'", fontSize: "20px", color: "#e8c99a" }}>
                    {Math.round(waterPoured)}<span style={{ fontSize: "13px", color: "rgba(200,160,100,0.6)", marginLeft: "3px" }}>ml</span>
                  </div>
                </div>
              )}
            </div>

            {/* Timer */}
            <div style={{ textAlign: "center", marginBottom: "24px" }}>
              <div style={{ position: "relative", display: "inline-block" }}>
                {running && <div style={{ position: "absolute", inset: "-8px", borderRadius: "50%", animation: "pulse-ring 1.5s ease-out infinite" }} />}
                <div style={{ fontFamily: "'Playfair Display'", fontSize: "clamp(56px,15vw,72px)", fontWeight: 900, color: done ? "#7ecfa3" : "#e8c99a", lineHeight: 1, letterSpacing: "0.04em", textShadow: done ? "0 0 30px rgba(126,207,163,0.4)" : "0 0 30px rgba(200,130,60,0.3)", transition: "color 0.5s, text-shadow 0.5s" }}>
                  {done ? "Done!" : formatTime(elapsed)}
                </div>
              </div>
              <div style={{ fontFamily: "'Lato'", fontSize: "11px", color: "rgba(200,160,100,0.5)", letterSpacing: "0.1em", textTransform: "uppercase", marginTop: "6px" }}>
                {done ? "Enjoy your brew" : `Total ${formatTime(totalTime)}`}
              </div>
            </div>

            {/* Stage Progress */}
            {!done && (
              <div style={{ marginBottom: "22px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                  <span style={{ fontFamily: "'Lato'", fontSize: "12px", color: "#e8c99a" }}>{running || elapsed > 0 ? currentStage?.label : "Ready to brew"}</span>
                  <span style={{ fontFamily: "'Lato'", fontSize: "12px", color: "rgba(200,160,100,0.5)" }}>{elapsed > 0 ? `Stage ${stageIdx + 1} / ${activeStages.length}` : ""}</span>
                </div>
                <div style={{ height: "6px", background: "rgba(255,255,255,0.06)", borderRadius: "6px", overflow: "hidden", marginBottom: "4px" }}>
                  <div style={{ height: "100%", width: `${totalProgress}%`, background: "linear-gradient(90deg,#8b4513,#c8823c)", borderRadius: "6px", transition: "width 0.5s ease" }} />
                </div>
                <div style={{ height: "3px", background: "rgba(255,255,255,0.04)", borderRadius: "3px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${stageProgress}%`, background: "#c8823c", borderRadius: "3px", transition: "width 0.8s ease" }} />
                </div>
              </div>
            )}

            {/* Stage List */}
            <div style={{ marginBottom: "24px" }}>
              {activeStages.map((s, i) => {
                const stageStart = activeStages.slice(0, i).reduce((a, x) => a + x.duration, 0);
                const stageEnd = stageStart + s.duration;
                const isActive = elapsed >= stageStart && elapsed < stageEnd && (running || elapsed > 0);
                const isComplete = elapsed >= stageEnd;
                return (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "8px 0", borderBottom: i < activeStages.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none", opacity: isComplete ? 0.4 : 1, transition: "opacity 0.3s" }}>
                    <div style={{ width: "22px", height: "22px", borderRadius: "50%", border: `1.5px solid ${isActive ? "#c8823c" : isComplete ? "#7ecfa3" : "rgba(255,255,255,0.15)"}`, background: isComplete ? "rgba(126,207,163,0.15)" : isActive ? "rgba(200,130,60,0.2)" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", flexShrink: 0, transition: "all 0.3s", color: isComplete ? "#7ecfa3" : "transparent" }}>
                      {isComplete ? "✓" : ""}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                        <span style={{ fontFamily: "'Lato'", fontSize: "13px", color: isActive ? "#e8c99a" : "rgba(200,160,100,0.6)", fontWeight: isActive ? 400 : 300 }}>{s.label}</span>
                        {s.bloom && <span style={{ fontSize: "10px", fontFamily: "'Lato'", letterSpacing: "0.08em", padding: "2px 7px", borderRadius: "10px", background: "rgba(107,163,214,0.12)", border: "1px solid rgba(107,163,214,0.3)", color: "#6ba3d6", textTransform: "uppercase" }}>bloom</span>}
                      </div>
                    </div>
                    <div style={{ fontFamily: "'Lato'", fontSize: "12px", color: "rgba(200,160,100,0.4)" }}>
                      {formatTime(s.duration)}
                      {s.water > 0 && <span style={{ color: "#6ba3d6", marginLeft: "6px" }}>{Math.round(s.water * water)}ml</span>}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Controls */}
            <div style={{ display: "flex", gap: "12px" }}>
              <button onClick={() => {
                if (!done) {
                  if (!running && elapsed === 0 && soundEnabled) beep("start");
                  setRunning(r => !r);
                }
              }} style={{ flex: 1, padding: "14px", borderRadius: "12px", border: "none", background: done ? "rgba(126,207,163,0.15)" : "linear-gradient(135deg,#8b4513,#c8823c)", color: done ? "#7ecfa3" : "#fff", fontSize: "14px", fontFamily: "'Lato', sans-serif", fontWeight: 400, letterSpacing: "0.1em", textTransform: "uppercase", cursor: done ? "default" : "pointer", boxShadow: done ? "none" : "0 4px 20px rgba(200,130,60,0.3)", transition: "all 0.2s" }}>
                {done ? "Complete" : running ? "Pause" : elapsed > 0 ? "Resume" : "Start"}
              </button>
              {/* Sound toggle */}
              <button
                onClick={() => setSoundEnabled(s => !s)}
                title={soundEnabled ? "Mute beeps" : "Unmute beeps"}
                style={{ padding: "14px 14px", borderRadius: "12px", border: `1px solid ${soundEnabled ? "rgba(200,130,60,0.4)" : "rgba(255,255,255,0.08)"}`, background: soundEnabled ? "rgba(200,130,60,0.08)" : "rgba(255,255,255,0.03)", color: soundEnabled ? "rgba(200,160,100,0.8)" : "rgba(200,160,100,0.25)", fontSize: "18px", cursor: "pointer", transition: "all 0.2s", position: "relative" }}>
                {soundEnabled ? "🔔" : "🔕"}
              </button>
              <button onClick={reset} style={{ padding: "14px 14px", borderRadius: "12px", border: "1px solid rgba(200,130,60,0.3)", background: "transparent", color: "rgba(200,160,100,0.6)", fontSize: "18px", cursor: "pointer", transition: "all 0.2s" }}>↺</button>
            </div>
          </>
        )}
      </div>

      <p style={{ marginTop: "20px", fontFamily: "'Lato', sans-serif", fontSize: "11px", color: "rgba(200,160,100,0.3)", letterSpacing: "0.08em", textAlign: "center" }}>
        Pour Over 1:15 · French Press 1:12 · Espresso 1:2 · AeroPress 1:13 · Cold Brew 1:8
      </p>
    </div>
  );
}
