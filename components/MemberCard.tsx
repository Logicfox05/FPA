import React from "react";
import {
  MapPin,
  Clock,
  Navigation,
  BatteryLow,
  BatteryMedium,
  BatteryFull,
  Pause,
  TriangleAlert,
  ExternalLink,
  Crown,
  Siren,
  BellRing,
  Hand,
} from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "./Avatar";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Separator } from "./Separator";
import type { CircleMemberView } from "../endpoints/circle/overview_GET.schema";
import styles from "./MemberCard.module.css";

const STALE_THRESHOLD_MIN = 60;
const LOW_BATTERY_THRESHOLD = 20;

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function minutesAgo(date: Date): number {
  return Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
}

function formatTimeAgo(minutes: number): string {
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function BatteryIndicator({ percent }: { percent: number }) {
  const low = percent <= LOW_BATTERY_THRESHOLD;
  const Icon = low ? BatteryLow : percent < 60 ? BatteryMedium : BatteryFull;
  return (
    <span className={`${styles.meta} ${low ? styles.metaWarning : ""}`}>
      <Icon size={15} />
      <span className={styles.tabular}>{percent}%</span>
    </span>
  );
}

interface Props {
  member: CircleMemberView;
  avatarUrl?: string | null;
  className?: string;
  onRequestCheckin?: () => void;
  checkinPending?: boolean;
}

export const MemberCard = ({
  member,
  avatarUrl,
  className,
  onRequestCheckin,
  checkinPending,
}: Props) => {
  const loc = member.latestLocation;
  const mins = loc ? minutesAgo(loc.recordedAt) : null;
  const stale = member.sharingEnabled && mins !== null && mins > STALE_THRESHOLD_MIN;
  const isSos = loc?.kind === "sos";
  const isLowBatteryPing = loc?.kind === "low_battery";
  const mapsUrl = loc
    ? `https://www.google.com/maps/search/?api=1&query=${loc.latitude},${loc.longitude}`
    : null;

  return (
    <article
      className={`${styles.card} ${member.isSelf ? styles.selfCard : ""} ${
        isSos ? styles.sosCard : ""
      } ${className || ""}`}
    >
      <div className={styles.header}>
        <Avatar className={styles.avatar}>
          {avatarUrl ? <AvatarImage src={avatarUrl} alt={member.displayName} /> : null}
          <AvatarFallback>{initialsOf(member.displayName)}</AvatarFallback>
        </Avatar>
        <div className={styles.identity}>
          <h3 className={styles.name}>
            {member.displayName}
            {member.isSelf ? <span className={styles.youTag}>You</span> : null}
          </h3>
          <span className={styles.relationship}>
            {member.isAdmin ? (
              <span className={styles.adminTag}>
                <Crown size={12} /> Admin
              </span>
            ) : null}
            {member.relationship || "Family member"}
          </span>
        </div>
        {isSos ? (
          <Badge variant="destructive" className={styles.statusBadge}>
            <Siren size={13} /> SOS
          </Badge>
        ) : member.sharingEnabled ? (
          stale ? (
            <Badge variant="warning" className={styles.statusBadge}>
              <TriangleAlert size={13} /> Stale
            </Badge>
          ) : (
            <Badge variant="success" className={styles.statusBadge}>
              <span className={styles.livePulse} /> Sharing
            </Badge>
          )
        ) : (
          <Badge variant="outline" className={styles.statusBadge}>
            <Pause size={13} /> Paused
          </Badge>
        )}
      </div>

      <Separator />

      {member.sharingEnabled && loc ? (
        <div className={styles.body}>
          {isSos ? (
            <div className={styles.sosNote}>
              <Siren size={15} /> Sent an SOS — this is where they are.
            </div>
          ) : isLowBatteryPing ? (
            <div className={styles.lowNote}>
              <BatteryLow size={15} /> Low-battery ping — roughly where they were
              as the phone was dying.
            </div>
          ) : null}
          <a
            className={styles.locationRow}
            href={mapsUrl ?? "#"}
            target="_blank"
            rel="noreferrer noopener"
          >
            <MapPin size={16} className={styles.locationIcon} />
            <span className={styles.coords}>
              {loc.latitude.toFixed(5)}, {loc.longitude.toFixed(5)}
            </span>
            <ExternalLink size={13} className={styles.extIcon} />
          </a>
          <div className={styles.metaRow}>
            <span className={styles.meta}>
              <Clock size={15} />
              {mins !== null ? formatTimeAgo(mins) : "—"}
            </span>
            {loc.accuracyMeters != null ? (
              <span className={styles.meta}>
                <Navigation size={15} />
                <span className={styles.tabular}>
                  ±{Math.round(loc.accuracyMeters)} m
                </span>
              </span>
            ) : null}
            {loc.batteryPercent != null ? (
              <BatteryIndicator percent={loc.batteryPercent} />
            ) : null}
          </div>
        </div>
      ) : member.sharingEnabled ? (
        <div className={styles.pausedBody}>
          <Clock size={16} />
          <span>Sharing is on — waiting for the first location…</span>
        </div>
      ) : (
        <div className={styles.pausedBody}>
          <Pause size={16} />
          <span>Not sharing location right now</span>
        </div>
      )}

      {!member.isSelf && onRequestCheckin ? (
        checkinPending ? (
          <div className={styles.checkinPending}>
            <BellRing size={14} /> Check-in requested
          </div>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className={styles.checkinButton}
            onClick={onRequestCheckin}
          >
            <Hand size={15} /> Ask for a check-in
          </Button>
        )
      ) : null}
    </article>
  );
};
