"use client";

import React, { useEffect, useMemo } from "react";
import type { HabitTrack, ResearchStudy } from "@/lib/hebb/types";
import { ExternalLink } from "lucide-react";
import { BrainAtlasSvg } from "./BrainAtlasSvg";

type ResearchTopic = "All" | "Urges" | "Sleep" | "Habits" | "Ethics";

interface ResearchTabViewProps {
  habit: HabitTrack;
  studies: ResearchStudy[];
  topic: ResearchTopic;
  highlightedStudyId: string | null;
  onChangeTopic: (topic: ResearchTopic) => void;
  onSelectStudyFromBrain: (studyId: string) => void;
}

export function ResearchTabView({
  habit,
  studies,
  topic,
  highlightedStudyId,
  onChangeTopic,
  onSelectStudyFromBrain,
}: ResearchTabViewProps) {
  const filteredStudies = useMemo(
    () => (topic === "All" ? studies : studies.filter((s) => s.topic === topic)),
    [studies, topic]
  );

  useEffect(() => {
    if (!highlightedStudyId) return;
    const id = setTimeout(() => {
      document
        .getElementById(`study-${highlightedStudyId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
    return () => clearTimeout(id);
  }, [highlightedStudyId, topic]);

  return (
    <div className="px-5 pt-4 pb-6 space-y-5">
      <p className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
        {habit.name} · {studies.length} peer-reviewed studies
      </p>

      <BrainAtlasSvg habit={habit} onOpenStudy={onSelectStudyFromBrain} />

      <div
        className="grid grid-cols-5 p-0.5 rounded-lg border text-xs"
        style={{
          borderColor: "var(--hebb-border)",
          backgroundColor: "var(--hebb-surface-recessed)",
        }}
        role="group"
        aria-label="Filter studies by topic"
      >
        {(["All", "Urges", "Sleep", "Habits", "Ethics"] as const).map((tp) => {
          const active = topic === tp;
          return (
            <button
              key={tp}
              type="button"
              aria-pressed={active}
              onClick={() => onChangeTopic(tp)}
              className="min-h-[32px] rounded-md font-medium truncate transition-colors"
              style={{
                backgroundColor: active ? "var(--hebb-surface-elevated)" : "transparent",
                color: active ? "var(--hebb-ink)" : "var(--hebb-ink-secondary)",
              }}
            >
              {tp}
            </button>
          );
        })}
      </div>

      <div className="divide-y border-t" style={{ borderColor: "var(--hebb-border)" }}>
        {filteredStudies.map((s) => {
          const hl = highlightedStudyId === s.id;
          return (
            <article
              key={s.id}
              id={`study-${s.id}`}
              className="py-4 space-y-1.5 transition-colors"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: hl ? "var(--hebb-surface-recessed)" : "transparent",
                marginLeft: hl ? "-12px" : 0,
                marginRight: hl ? "-12px" : 0,
                paddingLeft: hl ? "12px" : 0,
                paddingRight: hl ? "12px" : 0,
                borderRadius: hl ? "8px" : 0,
              }}
            >
              <div
                className="flex items-center justify-between gap-2 text-xs"
                style={{ color: "var(--hebb-ink-tertiary)" }}
              >
                <span>{s.topic}</span>
                <span className="tabular-nums">{s.identifier}</span>
              </div>
              <h3 className="text-sm font-semibold leading-snug">
                {s.authors} ({s.year})
              </h3>
              <p className="text-xs leading-relaxed" style={{ color: "var(--hebb-ink-secondary)" }}>
                {s.finding}
              </p>
              <p className="text-xs" style={{ color: "var(--hebb-green)" }}>
                {s.mapping}
              </p>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium underline underline-offset-2 pt-0.5"
                style={{ color: "var(--hebb-slate)" }}
              >
                Read source <ExternalLink className="w-3 h-3" />
              </a>
            </article>
          );
        })}
      </div>
    </div>
  );
}
