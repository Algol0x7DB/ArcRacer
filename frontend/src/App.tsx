import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "register", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }], outputs: [] },
  { name: "createRace", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }, { name: "pointReward", type: "uint256" }], outputs: [] },
  { name: "submitLap", type: "function", stateMutability: "nonpayable", inputs: [{ name: "raceId", type: "uint256" }], outputs: [] },
  { name: "getLeaderboard", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "", type: "tuple[]", components: [{ name: "addr", type: "address" }, { name: "name", type: "string" }, { name: "points", type: "uint256" }, { name: "laps", type: "uint256" }, { name: "joinedAt", type: "uint256" }] }] },
  { name: "getRace", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "name", type: "string" }, { name: "pointReward", type: "uint256" }, { name: "completions", type: "uint256" }, { name: "active", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "racers", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "addr", type: "address" }, { name: "name", type: "string" }, { name: "points", type: "uint256" }, { name: "laps", type: "uint256" }, { name: "joinedAt", type: "uint256" }] },
  { name: "registered", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "hasRaced", type: "function", stateMutability: "view", inputs: [{ name: "", type: "uint256" }, { name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "totalRacers", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "totalRaces", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#f97316";

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"race" | "board">("board");
  const [racerName, setRacerName] = useState("");
  const [raceName, setRaceName] = useState("");
  const [racePoints, setRacePoints] = useState(100);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: totalRacers, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalRacers" });
  const { data: totalRaces, refetch: refetchRaces } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalRaces" });
  const { data: leaderboard, refetch: refetchBoard } = useReadContract({ address: ADDR, abi: ABI, functionName: "getLeaderboard", args: [BigInt(20)] });
  const { data: isRegistered, refetch: refetchReg } = useReadContract({ address: ADDR, abi: ABI, functionName: "registered", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: myRacer } = useReadContract({ address: ADDR, abi: ABI, functionName: "racers", args: address ? [address] : undefined, query: { enabled: !!address && !!isRegistered } });

  useEffect(() => { if (isSuccess) { refetch(); refetchRaces(); refetchBoard(); refetchReg(); setRacerName(""); setRaceName(""); setTxHash(undefined); } }, [isSuccess]);

  const board = (leaderboard as any[]) ?? [];
  const totalRaceNum = Number(totalRaces ?? 0);
  const raceIds = Array.from({ length: Math.min(totalRaceNum, 5) }, (_, i) => i);
  const m = myRacer as any;

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🏎️ ArcRacer</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{totalRacers?.toString() ?? "0"} racers • {totalRaces?.toString() ?? "0"} races</div>
          </div>
          <ConnectButton />
        </div>

        {/* My stats */}
        {address && isRegistered && m && (
          <div style={{ background: "#1e293b", borderRadius: 10, padding: "12px 16px", marginBottom: 16, display: "flex", gap: 16 }}>
            <div style={{ fontSize: 24 }}>🏎️</div>
            <div>
              <div style={{ color: ACCENT, fontWeight: 700, fontSize: 14 }}>{m.name}</div>
              <div style={{ color: "#94a3b8", fontSize: 12 }}>{m.points.toString()} pts • {m.laps.toString()} laps</div>
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["board", "race"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "board" ? "🏆 Leaderboard" : "🏎️ Race"}
            </button>
          ))}
        </div>

        {tab === "board" && (
          <div>
            {board.length === 0 ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No racers yet. Be the first!</div> : (
              board.map((r: any, i: number) => (
                <div key={r.addr} style={{ background: "#1e293b", borderRadius: 10, padding: "12px 16px", marginBottom: 8, borderLeft: `3px solid ${i === 0 ? "#fbbf24" : i === 1 ? "#94a3b8" : i === 2 ? "#f97316" : "#334155"}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 18, fontWeight: 700, color: i === 0 ? "#fbbf24" : "#64748b" }}>#{i + 1}</span>
                      <div>
                        <div style={{ color: "#e2e8f0", fontSize: 14, fontWeight: 600 }}>{r.name}</div>
                        <div style={{ color: "#64748b", fontSize: 11 }}>{shortAddr(r.addr)} • {r.laps.toString()} laps</div>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ color: ACCENT, fontWeight: 700, fontSize: 16 }}>{r.points.toString()}</div>
                      <div style={{ color: "#64748b", fontSize: 11 }}>pts</div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "race" && (
          <div>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>Connect wallet first</div> : !isRegistered ? (
              <div style={{ background: "#1e293b", borderRadius: 12, padding: 20, marginBottom: 16 }}>
                <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Register your racer first</div>
                <input value={racerName} onChange={e => setRacerName(e.target.value)} placeholder="Your racer name..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "register", args: [racerName] }, { onSuccess: h => setTxHash(h) })} disabled={!racerName || isPending} style={{ width: "100%", padding: 10, background: racerName ? ACCENT : "#334155", color: "#fff", border: "none", borderRadius: 8, cursor: racerName ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 14 }}>
                  {isPending ? "Registering..." : "🏎️ Register Racer"}
                </button>
              </div>
            ) : (
              <>
                {/* Available races */}
                <div style={{ marginBottom: 16 }}>
                  {raceIds.map(raceId => <RaceCard key={raceId} raceId={raceId} address={address} writeContract={writeContract} isPending={isPending} onTx={h => setTxHash(h)} />)}
                  {totalRaceNum === 0 && <div style={{ textAlign: "center", color: "#64748b", padding: 20 }}>No races yet.</div>}
                </div>
                {/* Create race (owner only) */}
                <div style={{ background: "#1e293b", borderRadius: 12, padding: 16 }}>
                  <div style={{ color: "#64748b", fontSize: 12, marginBottom: 8 }}>Create Race (owner only)</div>
                  <input value={raceName} onChange={e => setRaceName(e.target.value)} placeholder="Race name..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "9px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 8 }} />
                  <div style={{ display: "flex", gap: 8 }}>
                    <input type="number" value={racePoints} onChange={e => setRacePoints(Number(e.target.value))} placeholder="Point reward" style={{ flex: 1, background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "9px 12px", color: "#e2e8f0", fontSize: 13 }} />
                    <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "createRace", args: [raceName, BigInt(racePoints)] }, { onSuccess: h => setTxHash(h) })} disabled={!raceName || isPending} style={{ padding: "9px 16px", background: ACCENT, color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 700, fontSize: 13 }}>Create</button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function RaceCard({ raceId, address, writeContract, isPending, onTx }: any) {
  const { data: race } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRace", args: [BigInt(raceId)] });
  const { data: hasRaced } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasRaced", args: [BigInt(raceId), address as `0x${string}`], query: { enabled: !!address } });
  if (!race) return null;
  const r = race as any;
  return (
    <div style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", marginBottom: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ color: "#e2e8f0", fontSize: 14, fontWeight: 600 }}>{r.name}</div>
          <div style={{ color: "#64748b", fontSize: 12 }}>+{r.pointReward.toString()} pts • {r.completions.toString()} completions</div>
        </div>
        {hasRaced ? (
          <span style={{ color: "#4ade80", fontSize: 12, fontWeight: 700 }}>✅ Done</span>
        ) : r.active ? (
          <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "submitLap", args: [BigInt(raceId)] }, { onSuccess: onTx })} disabled={isPending} style={{ padding: "6px 14px", background: "#f97316", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>
            🏁 Race
          </button>
        ) : <span style={{ color: "#64748b", fontSize: 11 }}>Inactive</span>}
      </div>
    </div>
  );
}
