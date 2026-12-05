import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Shield,
  ShieldCheck,
  MapPinCheck,
  Users,
  Copy,
  LogOut,
  CircleCheck,
  TriangleAlert,
  RefreshCw,
  MapPinOff,
  Siren,
  BellRing,
  Clock3,
  X,
} from "lucide-react";
import { useAuth } from "../helpers/useAuth";
import { useCircleOverview } from "../helpers/useCircleOverview";
import { useToggleSharing } from "../helpers/useToggleSharing";
import { useLocationSharing } from "../helpers/useLocationSharing";
import { useSendSos } from "../helpers/useSendSos";
import { useCheckinRequest } from "../helpers/useCheckinRequest";
import { useCheckinRespond } from "../helpers/useCheckinRespond";
import { useAnswerCheckin } from "../helpers/useAnswerCheckin";
import { CircleOnboarding } from "../components/CircleOnboarding";
import { MemberCard } from "../components/MemberCard";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Switch } from "../components/Switch";
import { Spinner } from "../components/Spinner";
import { ThemeModeSwitch } from "../components/ThemeModeSwitch";
import { toast } from "../helpers/toast";
import styles from "./_index.module.css";

function shareSubtitle(
  selfSharing: boolean,
  status: string,
  lastReportedAt: Date | null,
): string {
  if (!selfSharing) {
    return "Off — no one can see your location. Turn on only when you choose to.";
  }
  if (status === "starting") return "On — getting your location…";
  if (status === "active" && lastReportedAt) {
    return `On — your family can see your location. Last updated ${lastReportedAt.toLocaleTimeString()}.`;
  }
  return "On — your family can see your location while this app is open.";
}

const WATCH_DURATIONS = [
  { label: "20 min", minutes: 20 },
  { label: "1 hour", minutes: 60 },
  { label: "3 hours", minutes: 180 },
];

export default function IndexPage() {
  const { authState, logout } = useAuth();
  const [live, setLive] = useState(false);
  const [sosArmed, setSosArmed] = useState(false);
  const [requestedIds, setRequestedIds] = useState<Set<number>>(new Set());

  const overviewQuery = useCircleOverview(live);
  const toggleSharing = useToggleSharing();
  const sendSos = useSendSos();
  const checkinRequest = useCheckinRequest();
  const checkinRespond = useCheckinRespond();
  const answerCheckin = useAnswerCheckin();

  const data = overviewQuery.data;
  const selfSharing = data?.hasCircle ? data.me.sharingEnabled : false;
  const sharingUntil = data?.hasCircle ? data.me.sharingUntil : null;

  useEffect(() => {
    setLive(selfSharing);
  }, [selfSharing]);

  const sharing = useLocationSharing(selfSharing);

  const handleToggle = (checked: boolean) => {
    toggleSharing.mutate(
      { enabled: checked },
      {
        onError: (err) =>
          toast.error(
            err instanceof Error ? err.message : "Couldn't update sharing.",
          ),
      },
    );
  };

  const handleWatchMe = (minutes: number) => {
    toggleSharing.mutate(
      { enabled: true, durationMinutes: minutes },
      {
        onSuccess: () => toast.success(`Sharing for the next ${minutes} min`),
        onError: (err) =>
          toast.error(
            err instanceof Error ? err.message : "Couldn't start sharing.",
          ),
      },
    );
  };

  const handleSos = () => {
    if (!sosArmed) {
      setSosArmed(true);
      return;
    }
    sendSos.mutate(undefined, {
      onSuccess: () => {
        toast.success("SOS sent to your circle with your location");
        setSosArmed(false);
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : "Couldn't send SOS.");
        setSosArmed(false);
      },
    });
  };

  const handleRequestCheckin = (userId: number, name: string) => {
    setRequestedIds((prev) => new Set(prev).add(userId));
    checkinRequest.mutate(
      { targetUserId: userId },
      {
        onSuccess: () => toast.success(`Asked ${name} to check in`),
        onError: (err) => {
          toast.error(
            err instanceof Error ? err.message : "Couldn't send the request.",
          );
          setRequestedIds((prev) => {
            const next = new Set(prev);
            next.delete(userId);
            return next;
          });
        },
      },
    );
  };

  const handleAnswerCheckin = () => {
    answerCheckin.mutate(undefined, {
      onSuccess: () => toast.success("Shared your location"),
      onError: (err) =>
        toast.error(
          err instanceof Error ? err.message : "Couldn't share your location.",
        ),
    });
  };

  const handleDecline = (id: number) => {
    checkinRespond.mutate(
      { requestId: id, action: "decline" },
      {
        onError: (err) =>
          toast.error(
            err instanceof Error ? err.message : "Couldn't decline.",
          ),
      },
    );
  };

  const handleCopyCode = (code: string) => {
    if (!navigator.clipboard) {
      toast.error("Copy isn't available here — select the code manually.");
      return;
    }
    navigator.clipboard.writeText(code).then(
      () => toast.success("Invite code copied"),
      () => toast.error("Couldn't copy — select the code manually."),
    );
  };

  const userName =
    authState.type === "authenticated" ? authState.user.displayName : "";

  return (
    <div className={styles.page}>
      <title>Family Safety Circle</title>
      <header className={styles.topBar}>
        <div className={styles.brand}>
          <span className={styles.brandMark}>
            <Shield size={20} />
          </span>
          <div>
            <h1 className={styles.brandName}>Family Safety Circle</h1>
            {userName ? (
              <span className={styles.greeting}>Signed in as {userName}</span>
            ) : null}
          </div>
        </div>
        <div className={styles.topActions}>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/verify">
              <MapPinCheck size={16} /> Verify
            </Link>
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/my-data">
              <ShieldCheck size={16} /> My data
            </Link>
          </Button>
          <ThemeModeSwitch />
          <Button variant="ghost" size="sm" onClick={() => logout()}>
            <LogOut size={16} /> Sign out
          </Button>
        </div>
      </header>

      <main className={styles.main}>
        {overviewQuery.isLoading ? (
          <div className={styles.centerState}>
            <Spinner size="lg" />
            <p>Loading your circle…</p>
          </div>
        ) : overviewQuery.isError ? (
          <div className={styles.centerState}>
            <TriangleAlert size={28} className={styles.errorIcon} />
            <p>We couldn't load your circle.</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => overviewQuery.refetch()}
            >
              <RefreshCw size={15} /> Try again
            </Button>
          </div>
        ) : data && !data.hasCircle ? (
          <div className={styles.onboardingWrap}>
            <CircleOnboarding />
          </div>
        ) : data && data.hasCircle ? (
          <>
            <div className={styles.circleBar}>
              <div className={styles.circleInfo}>
                <span className={styles.circleLabel}>
                  <Users size={14} /> Circle
                </span>
                <span className={styles.circleName}>{data.circle.name}</span>
              </div>
              <button
                type="button"
                className={styles.inviteChip}
                onClick={() => handleCopyCode(data.circle.inviteCode)}
                title="Copy invite code"
              >
                <span className={styles.inviteLabel}>Invite code</span>
                <span className={styles.inviteCode}>
                  {data.circle.inviteCode}
                </span>
                <Copy size={14} />
              </button>
            </div>

            {data.recentSos.length > 0 ? (
              <div className={styles.sosAlert} role="alert">
                <Siren size={20} />
                <div className={styles.sosAlertBody}>
                  {data.recentSos.map((s) => (
                    <a
                      key={`${s.userId}-${s.recordedAt}`}
                      className={styles.sosAlertRow}
                      href={`https://www.google.com/maps/search/?api=1&query=${s.latitude},${s.longitude}`}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      <strong>{s.displayName} sent an SOS</strong>
                      <span>
                        {new Date(s.recordedAt).toLocaleTimeString()} · tap to
                        see location
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            ) : null}

            {data.pendingCheckins.map((c) => (
              <div key={c.id} className={styles.checkinPrompt} role="status">
                <BellRing size={18} className={styles.checkinIcon} />
                <div className={styles.checkinText}>
                  <strong>{c.requesterName} asked you to check in.</strong>
                  <span>Share your location once, or decline.</span>
                </div>
                <div className={styles.checkinActions}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDecline(c.id)}
                    disabled={checkinRespond.isPending}
                  >
                    <X size={15} /> Decline
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleAnswerCheckin}
                    disabled={answerCheckin.isPending}
                  >
                    {answerCheckin.isPending ? (
                      <>
                        <Spinner size="sm" /> Sharing…
                      </>
                    ) : (
                      "Share my location"
                    )}
                  </Button>
                </div>
              </div>
            ))}

            {selfSharing && sharing.status === "error" && sharing.error ? (
              <div className={`${styles.banner} ${styles.bannerError}`} role="alert">
                <MapPinOff size={18} />
                <span>{sharing.error}</span>
              </div>
            ) : null}

            {selfSharing ? (
              <div className={styles.banner} role="status">
                <span className={styles.bannerPulse} />
                <span>
                  You're sharing your location with {data.circle.name}.
                  {sharingUntil
                    ? ` Auto-stops at ${new Date(sharingUntil).toLocaleTimeString()}.`
                    : " Everyone here can see where you are."}
                </span>
              </div>
            ) : null}

            <section className={styles.shareControl}>
              <div className={styles.shareControlText}>
                <h2 className={styles.shareTitle}>Share my location</h2>
                <p className={styles.shareSubtitle}>
                  {shareSubtitle(
                    selfSharing,
                    sharing.status,
                    sharing.lastReportedAt,
                  )}
                </p>
                {!selfSharing ? (
                  <div className={styles.watchMeRow}>
                    <span className={styles.watchMeLabel}>
                      <Clock3 size={14} /> Or share for a set time:
                    </span>
                    {WATCH_DURATIONS.map((d) => (
                      <Button
                        key={d.minutes}
                        variant="outline"
                        size="sm"
                        onClick={() => handleWatchMe(d.minutes)}
                        disabled={toggleSharing.isPending}
                      >
                        {d.label}
                      </Button>
                    ))}
                  </div>
                ) : null}
              </div>
              <Switch
                checked={selfSharing}
                disabled={toggleSharing.isPending}
                onCheckedChange={handleToggle}
                aria-label="Share my location"
              />
            </section>

            <section className={styles.sosSection}>
              <div className={styles.sosText}>
                <h2 className={styles.sosTitle}>
                  <Siren size={18} /> Emergency SOS
                </h2>
                <p className={styles.sosSubtitle}>
                  Instantly send your current location to everyone in your
                  circle.
                </p>
              </div>
              {sosArmed ? (
                <div className={styles.sosConfirm}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSosArmed(false)}
                    disabled={sendSos.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={handleSos}
                    disabled={sendSos.isPending}
                    className={styles.sosButton}
                  >
                    {sendSos.isPending ? (
                      <>
                        <Spinner size="sm" /> Sending…
                      </>
                    ) : (
                      "Confirm — send SOS"
                    )}
                  </Button>
                </div>
              ) : (
                <Button
                  variant="destructive"
                  onClick={handleSos}
                  className={styles.sosButton}
                >
                  <Siren size={16} /> Send SOS
                </Button>
              )}
            </section>

            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Your circle</h2>
              <Badge variant="secondary" className={styles.countBadge}>
                <CircleCheck size={13} />{" "}
                {data.members.filter((m) => m.sharingEnabled).length} sharing now
              </Badge>
            </div>

            <div className={styles.memberGrid}>
              {data.members.map((member) => (
                <MemberCard
                  key={member.userId}
                  member={member}
                  avatarUrl={member.avatarUrl}
                  onRequestCheckin={
                    member.isSelf
                      ? undefined
                      : () =>
                          handleRequestCheckin(member.userId, member.displayName)
                  }
                  checkinPending={requestedIds.has(member.userId)}
                />
              ))}
            </div>

            <footer className={styles.consentNote}>
              <Shield size={14} />
              <span>
                Everyone in this circle agreed to share their location. Each
                person can turn sharing off at any time, and location updates
                only happen while the app is open.
              </span>
            </footer>
          </>
        ) : null}
      </main>
    </div>
  );
}
