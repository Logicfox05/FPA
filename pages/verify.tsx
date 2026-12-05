import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  MapPinCheck,
  ShieldAlert,
  ShieldCheck,
  Info,
  Download,
  Trash2,
  ChevronDown,
  CircleCheck,
  CircleAlert,
  CircleHelp,
} from "lucide-react";
import { useVerificationConsent } from "../helpers/useVerificationConsent";
import { useSetVerificationConsent } from "../helpers/useSetVerificationConsent";
import { useVerifyLocation } from "../helpers/useVerifyLocation";
import { useVerificationHistory } from "../helpers/useVerificationHistory";
import { usePurgeVerifications } from "../helpers/usePurgeVerifications";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Spinner } from "../components/Spinner";
import { Badge } from "../components/Badge";
import { Separator } from "../components/Separator";
import { toast } from "../helpers/toast";
import type { VerifyResult } from "../endpoints/verification/verify_POST.schema";
import styles from "./verify.module.css";

function reasonText(reason: string): string {
  if (reason === "ip_mismatch")
    return "Your GPS is far from your network (IP) location.";
  if (reason === "declared_mismatch")
    return "Your GPS is far from the location you declared.";
  return reason;
}

function ResultCard({ result }: { result: VerifyResult }) {
  const address =
    [
      result.geocoded.road,
      result.geocoded.city,
      result.geocoded.state,
      result.geocoded.country,
    ]
      .filter(Boolean)
      .join(", ") || "Address unavailable";

  return (
    <section
      className={`${styles.resultCard} ${
        result.flagged ? styles.resultFlagged : styles.resultClean
      }`}
    >
      <div className={styles.resultHead}>
        {result.flagged ? (
          <CircleAlert size={22} className={styles.resultIconFlag} />
        ) : (
          <CircleCheck size={22} className={styles.resultIconOk} />
        )}
        <div>
          <h3 className={styles.resultTitle}>
            {result.flagged
              ? "Location mismatch detected"
              : "No mismatch detected"}
          </h3>
          <span className={styles.resultTime}>
            {new Date(result.createdAt).toLocaleString()}
          </span>
        </div>
      </div>

      {result.flagged ? (
        <ul className={styles.reasonList}>
          {result.reasons.map((r) => (
            <li key={r}>{reasonText(r)}</li>
          ))}
        </ul>
      ) : null}

      <Separator />

      <dl className={styles.resultGrid}>
        <div>
          <dt>GPS address</dt>
          <dd>{address}</dd>
        </div>
        <div>
          <dt>Network (IP) location</dt>
          <dd>
            {result.ip
              ? `${result.ip.city ?? "?"}, ${result.ip.country ?? "?"}`
              : "Unverifiable (no network location)"}
          </dd>
        </div>
        <div>
          <dt>GPS vs network</dt>
          <dd>
            {result.ipDistanceKm !== null
              ? `${result.ipDistanceKm.toFixed(1)} km apart`
              : "—"}
          </dd>
        </div>
        {result.declaredDistanceKm !== null ? (
          <div>
            <dt>GPS vs your declared spot</dt>
            <dd>{result.declaredDistanceKm.toFixed(2)} km apart</dd>
          </div>
        ) : null}
      </dl>

      <p className={styles.caveat}>
        <Info size={13} /> This is a risk signal, not proof. It can be wrong, and
        rooted or modified devices can bypass it.
      </p>
    </section>
  );
}

export default function VerifyPage() {
  const consentQuery = useVerificationConsent();
  const setConsent = useSetVerificationConsent();
  const verify = useVerifyLocation();
  const historyQuery = useVerificationHistory(
    consentQuery.data?.hasActiveConsent === true,
  );
  const purge = usePurgeVerifications();

  const [showDeclared, setShowDeclared] = useState(false);
  const [declaredLat, setDeclaredLat] = useState("");
  const [declaredLng, setDeclaredLng] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const consent = consentQuery.data;

  const handleVerify = () => {
    let declared: { latitude: number; longitude: number } | null = null;
    if (showDeclared && (declaredLat.trim() || declaredLng.trim())) {
      const lat = Number(declaredLat);
      const lng = Number(declaredLng);
      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        toast.error("Enter valid coordinates, or clear them.");
        return;
      }
      declared = { latitude: lat, longitude: lng };
    }
    verify.mutate(
      { declared },
      {
        onError: (err) =>
          toast.error(
            err instanceof Error ? err.message : "Couldn't verify location.",
          ),
      },
    );
  };

  const handleExport = () => {
    const items = historyQuery.data?.items ?? [];
    const blob = new Blob([JSON.stringify(items, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-verification-history.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded your verification history");
  };

  const handleDelete = () => {
    purge.mutate(
      { confirm: true },
      {
        onSuccess: (res) => {
          toast.success(`Deleted ${res.deleted} verification records`);
          setConfirmingDelete(false);
        },
        onError: (err) =>
          toast.error(
            err instanceof Error ? err.message : "Couldn't delete history.",
          ),
      },
    );
  };

  return (
    <div className={styles.page}>
      <title>Verify location · Family Safety Circle</title>
      <header className={styles.topBar}>
        <Button variant="ghost" size="sm" asChild>
          <Link to="/">
            <ArrowLeft size={16} /> Back
          </Link>
        </Button>
        <div className={styles.titleBlock}>
          <span className={styles.mark}>
            <MapPinCheck size={18} />
          </span>
          <h1 className={styles.title}>Location verification</h1>
        </div>
      </header>

      <main className={styles.main}>
        {consentQuery.isLoading ? (
          <div className={styles.center}>
            <Spinner size="lg" />
          </div>
        ) : !consent ? (
          <div className={styles.center}>
            <p>Couldn't load verification.</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => consentQuery.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : !consent.hasActiveConsent ? (
          <section className={styles.consentCard}>
            <span className={styles.consentMark}>
              <ShieldAlert size={22} />
            </span>
            <h2 className={styles.consentTitle}>{consent.disclosure.title}</h2>
            <ul className={styles.disclosureList}>
              {consent.disclosure.bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
            <Button
              onClick={() =>
                setConsent.mutate(
                  { action: "grant" },
                  {
                    onSuccess: () => toast.success("Consent recorded"),
                    onError: (err) =>
                      toast.error(
                        err instanceof Error
                          ? err.message
                          : "Couldn't record consent.",
                      ),
                  },
                )
              }
              disabled={setConsent.isPending}
              className={styles.fullButton}
            >
              {setConsent.isPending ? (
                <>
                  <Spinner size="sm" /> Saving…
                </>
              ) : (
                "I understand and consent"
              )}
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/">Not now</Link>
            </Button>
          </section>
        ) : (
          <>
            <section className={styles.verifyCard}>
              <div className={styles.verifyHead}>
                <h2 className={styles.verifyTitle}>Verify my location now</h2>
                <Badge variant="success" className={styles.consentBadge}>
                  <ShieldCheck size={13} /> Consented
                </Badge>
              </div>
              <p className={styles.verifySub}>
                We'll read your GPS (with your permission) and compare it with
                your network location. You'll see the result right away.
              </p>

              <button
                type="button"
                className={styles.declaredToggle}
                onClick={() => setShowDeclared((s) => !s)}
              >
                <ChevronDown
                  size={15}
                  className={showDeclared ? styles.chevronOpen : ""}
                />
                Advanced: compare against specific coordinates
              </button>
              {showDeclared ? (
                <div className={styles.declaredRow}>
                  <Input
                    placeholder="Latitude (e.g. 28.5583)"
                    value={declaredLat}
                    inputMode="decimal"
                    onChange={(e) => setDeclaredLat(e.target.value)}
                  />
                  <Input
                    placeholder="Longitude (e.g. 77.2064)"
                    value={declaredLng}
                    inputMode="decimal"
                    onChange={(e) => setDeclaredLng(e.target.value)}
                  />
                </div>
              ) : null}

              <Button
                onClick={handleVerify}
                disabled={verify.isPending}
                className={styles.fullButton}
              >
                {verify.isPending ? (
                  <>
                    <Spinner size="sm" /> Verifying…
                  </>
                ) : (
                  <>
                    <MapPinCheck size={16} /> Verify my location
                  </>
                )}
              </Button>
            </section>

            {verify.data ? <ResultCard result={verify.data} /> : null}

            <section className={styles.historySection}>
              <div className={styles.historyHead}>
                <h2 className={styles.historyTitle}>Your verification history</h2>
                <span className={styles.historyNote}>Only you can see this</span>
              </div>

              {historyQuery.isLoading ? (
                <div className={styles.center}>
                  <Spinner />
                </div>
              ) : (historyQuery.data?.items.length ?? 0) === 0 ? (
                <p className={styles.empty}>No verifications yet.</p>
              ) : (
                <ul className={styles.historyList}>
                  {historyQuery.data!.items.map((item) => (
                    <li key={item.id} className={styles.historyItem}>
                      <span className={styles.historyIcon}>
                        {item.flagged ? (
                          <CircleAlert size={18} className={styles.flagIcon} />
                        ) : item.ipDistanceKm === null ? (
                          <CircleHelp size={18} className={styles.unknownIcon} />
                        ) : (
                          <CircleCheck size={18} className={styles.okIcon} />
                        )}
                      </span>
                      <div className={styles.historyBody}>
                        <span className={styles.historyAddr}>{item.address}</span>
                        <span className={styles.historyMeta}>
                          {new Date(item.createdAt).toLocaleString()}
                          {item.ipDistanceKm !== null
                            ? ` · ${item.ipDistanceKm.toFixed(0)} km from network`
                            : " · network unverifiable"}
                        </span>
                      </div>
                      {item.flagged ? (
                        <Badge variant="destructive" className={styles.historyBadge}>
                          Mismatch
                        </Badge>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}

              <div className={styles.historyActions}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExport}
                  disabled={(historyQuery.data?.items.length ?? 0) === 0}
                >
                  <Download size={15} /> Export
                </Button>
                {confirmingDelete ? (
                  <div className={styles.confirmInline}>
                    <span>Delete all verification history?</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmingDelete(false)}
                      disabled={purge.isPending}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={handleDelete}
                      disabled={purge.isPending}
                    >
                      {purge.isPending ? <Spinner size="sm" /> : "Delete"}
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setConfirmingDelete(true)}
                    disabled={(historyQuery.data?.items.length ?? 0) === 0}
                  >
                    <Trash2 size={15} /> Delete history
                  </Button>
                )}
              </div>
            </section>

            <button
              type="button"
              className={styles.withdrawLink}
              onClick={() =>
                setConsent.mutate(
                  { action: "withdraw" },
                  {
                    onSuccess: () =>
                      toast.success("Consent withdrawn. Verification is off."),
                    onError: (err) =>
                      toast.error(
                        err instanceof Error
                          ? err.message
                          : "Couldn't withdraw consent.",
                      ),
                  },
                )
              }
              disabled={setConsent.isPending}
            >
              Withdraw my consent to location verification
            </button>
          </>
        )}
      </main>
    </div>
  );
}
