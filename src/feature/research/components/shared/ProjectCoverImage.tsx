import { useState } from "react";
import { cn } from "@/utils/classNames";
import { formatProjectIssueNumber } from "../project/projectIssue";

interface ProjectCoverImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  /** Printed on the paper tile when the topic has no usable photo. */
  issueNumber?: number | null;
}

export function ProjectCoverImage({ src, alt, className = "", issueNumber }: ProjectCoverImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;
  const issueNumberLabel = formatProjectIssueNumber(issueNumber);

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-[var(--research-head)] [container-type:inline-size]",
        className
      )}
    >
      {showImage ? (
        <img
          src={src ?? undefined}
          alt={alt}
          className="absolute inset-0 block h-full w-full object-cover"
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src ?? null)}
        />
      ) : (
        <div role="img" aria-label={alt} className="absolute inset-0 flex items-center justify-center">
          {issueNumberLabel && (
            <span
              aria-hidden="true"
              className="font-medium tabular-nums text-[color-mix(in_srgb,var(--paper-foreground)_32%,transparent)]"
              style={{ fontFamily: "var(--font-mono)", fontSize: "clamp(1.25rem, 16cqi, 3.5rem)" }}
            >
              {issueNumberLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
