import { createContext, useContext, useState, useRef, useEffect } from "react";
import api from "../api";

const ChallengeContext = createContext();

export function useChallengeSetup() {
  return useContext(ChallengeContext);
}

export function ChallengeProvider({ children }) {
  // Challenge Info
  const [challenge, setChallenge] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [wsUrl, setWsUrl] = useState(null);
  const [sessionId, setSessionId] = useState(null)
  // Timer State
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef(null);
  const startTimeRef = useRef(null);
  const elapsedRef = useRef(0);

  const startTimer = () => {
    if (!startTimeRef.current) {
      startTimeRef.current = Date.now() - elapsedRef.current;
    }

    const tick = () => {
      if (startTimeRef.current) {
        const currentElapsed = Date.now() - startTimeRef.current;
        elapsedRef.current = currentElapsed;
        setElapsed(currentElapsed);
        timerRef.current = requestAnimationFrame(tick);
      }
    };

    if (!timerRef.current) {
      timerRef.current = requestAnimationFrame(tick);
    }
  };

  const stopTimer = () => {
    if (timerRef.current) {
      cancelAnimationFrame(timerRef.current);
      timerRef.current = null;
    }
    elapsedRef.current = 0;
    startTimeRef.current = null;
  };

  const resetTimer = () => {
    stopTimer();
  };

  const fetchChallenge = async (difficulty, model, sessionId) => {
    try {
      setGenerating(true);
      setChallenge(null);
      resetTimer();
      const available = ["Beginner", "Intermediate", "Advanced"];

      const queryDiff =
        difficulty === "All"
          ? available[Math.floor(Math.random() * available.length)]
          : difficulty;
      const queryParams = new URLSearchParams({
        difficulty: queryDiff,
        model,
      });
      if (sessionId) {
        queryParams.set("sessionId", sessionId);
      }

      console.log(sessionId)
      const res = await api.get(
        `/challenge/generate?${queryParams.toString()}`,
      );

      console.log(res.data);
      if (res.data && res.data.challenge && res.data.wsUrl) {
        setChallenge(res.data.challenge);
        setWsUrl(res.data.wsUrl);
      }
     
      if(res.data.sessionId){
        setSessionId(res.data.sessionId)
      }
      startTimer();
      return true;
    } catch (err) {
      console.error(err);
      return false;
    } finally {
      setGenerating(false);
    }
  };

  const clearChallenge = () => {
    setChallenge(null);
    resetTimer();
  };

  return (
    <ChallengeContext.Provider
      value={{
        challenge,
        setChallenge,
        generating,
        fetchChallenge,
        clearChallenge,
        sessionId,
        elapsed,
        stopTimer,
        startTimer,
        wsUrl,
      }}
    >
      {children}
    </ChallengeContext.Provider>
  );
}
