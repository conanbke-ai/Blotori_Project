"use client";

import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { getStylePreviewSampleSet } from "./style-preview-samples";
import type { StyleId, StyleIntensity } from "../lib/domain/types";

const intensityLabel: Record<StyleIntensity, string> = {
  1: "절제됨",
  2: "부드러움",
  3: "자연스러움",
  4: "적극적",
  5: "개성 강함",
};

type AnchorRect = {
  left: number;
  top: number;
  width: number;
};

function getAnchorRect(field: HTMLElement): AnchorRect {
  const rect = field.getBoundingClientRect();
  const viewportPadding = 12;
  const preferredWidth = Math.min(Math.max(rect.width, 260), 340);
  const left = Math.min(
    Math.max(viewportPadding, rect.left),
    Math.max(viewportPadding, window.innerWidth - preferredWidth - viewportPadding),
  );

  return {
    left,
    top: Math.min(rect.bottom + 8, Math.max(viewportPadding, window.innerHeight - 330)),
    width: preferredWidth,
  };
}

type StylePreviewPortalProps = {
  styleId: StyleId | null;
  intensity: StyleIntensity;
  styleFieldRef: RefObject<HTMLLabelElement | null>;
  intensityFieldRef: RefObject<HTMLLabelElement | null>;
};

export default function StylePreviewPortal({ styleId, intensity, styleFieldRef, intensityFieldRef }: StylePreviewPortalProps) {
  const [anchor, setAnchor] = useState<AnchorRect | null>(null);

  useEffect(() => {
    const styleField = styleFieldRef.current;
    const intensityField = intensityFieldRef.current;
    if (!styleField || !intensityField) return;

    const show = () => setAnchor(getAnchorRect(intensityField));
    const hide = (event: FocusEvent | MouseEvent) => {
      const next = event.relatedTarget;
      if (next instanceof Node && (styleField.contains(next) || intensityField.contains(next))) return;
      setAnchor(null);
    };
    const reposition = () => setAnchor((current) => current ? getAnchorRect(intensityField) : null);
    const fields = [styleField, intensityField];

    for (const field of fields) {
      field.addEventListener("focusin", show);
      field.addEventListener("focusout", hide);
      field.addEventListener("mouseenter", show);
      field.addEventListener("mouseleave", hide);
    }
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);

    return () => {
      for (const field of fields) {
        field.removeEventListener("focusin", show);
        field.removeEventListener("focusout", hide);
        field.removeEventListener("mouseenter", show);
        field.removeEventListener("mouseleave", hide);
      }
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [styleFieldRef, intensityFieldRef]);

  useLayoutEffect(() => {
    const field = intensityFieldRef.current;
    if (field) setAnchor((current) => current ? getAnchorRect(field) : null);
  }, [styleId, intensityFieldRef]);

  if (!anchor || !styleId) return null;

  const sampleSet = getStylePreviewSampleSet(styleId, intensity);
  const sample = sampleSet?.samples[intensity];
  const content = sample ? (
    <div className="stylePreviewCard" aria-live="polite">
      <div className="stylePreviewHeader">
        <strong>문체 미리보기</strong>
        <span>강도 {intensity} · {intensityLabel[intensity]}</span>
      </div>
      <div className="stylePreviewBody">
        <p className="stylePreviewTitle">{sample.title}</p>
        <p className="stylePreviewIntro">{sample.intro}</p>
        <p className="stylePreviewHeading">{sample.heading}</p>
        <p className="stylePreviewText">{sample.body}</p>
      </div>
    </div>
  ) : styleId === "auto" ? (
    <p className="stylePreviewEmpty">자동 추천은 실제 주제와 목적에 따라 문체가 결정되므로 고정 예시를 사용하지 않아요.</p>
  ) : styleId === "custom" ? (
    <p className="stylePreviewEmpty">직접 설정 문체는 입력한 요청을 실제 생성 프롬프트에서 해석해 적용해요.</p>
  ) : null;

  if (!content) return null;

  return createPortal(
    <div
      className="stylePreviewFloating"
      style={{ left: anchor.left, top: anchor.top, width: anchor.width }}
    >
      {content}
    </div>,
    document.body,
  );
}
