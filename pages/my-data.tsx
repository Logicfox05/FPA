import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  ArrowLeft,
  Eye,
  EyeOff,
  Download,
  Trash2,
  MapPin,
  Clock,
  Users,
} from "lucide-react";
import { useMyData } from "../helpers/useMyData";
import { usePurgeMyData } from "../helpers/usePurgeMyData";
import { Button } from "../components/Button";
import { Spinner } from "../components/Spinner";
import { Badge } from "../components/Badge";
import { toast } from "../helpers/toast";
import styles from "./my-data.module.css";

function fmt(d: Date | null): string {
  return d ? new Date(d).toLocaleString() : "—";
}

export default function MyDataPage() {
  const { data, isLoading, isError, refetch } = useMyData();
  const purge = usePurgeMyData();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleExport = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-family-safety-data.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded your data summary");
  };

  const handleDelete = () => {
    purge.mutate(
      { confirm: true },
      {
        onSuccess: (res) => {
          toast.success(`Deleted ${res.deleted} location records`);
          setConfirmingDelete(false);
        },
        onError: (err) =>
          toast.error(
            err instanceof Error ? err.message : "Couldn't delete your history.",
          ),
      },
    );
  };

  return (
    <div className={styles.page}>
      <title>My data · Family Safety Circle</title>
      <header className={styles.topBar}>
        <Button variant="ghost" size="sm" asChild>
          <Link to="/">
            <ArrowLeft size={16} /> Back
          </Link>
        </Button>
        <div className={styles.titleBlock}>
          <span className={styles.mark}>
            <ShieldCheck size={18} />
          </span>
          <h1 className={styles.title}>Your data, your control</h1>
        </div>
      </header>

      <main className={styles.main}>
        <p className={styles.intro}>
          Everything this app knows about you is below. Your location data is
          only ever seen by your own family circle — it's never sold or shared
          with anyone else. You can export it or delete it any time.
        </p>

        {isLoading ? (
          <div className={styles.center}>
            <Spinner size="lg" />
          </div>
        ) : isError || !data ? (
          <div className={styles.center}>
            <p>Couldn't load your data.</p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <>
            <section className={styles.card}>
              <h2 className={styles.cardTitle}>
                {data.sharingActive ? <Eye size={16} /> : <EyeOff size={16} />}
                Who can see your location right now
              </h2>
              {data.sharingActive && data.visibleTo.length > 0 ? (
                <>
                  <div className={styles.chips}>
                    {data.visibleTo.map((name) => (
                      <Badge key={name} variant="secondary" className={styles.chip}>
                        {name}
                      </Badge>
                    ))}
                  </div>
                  <p className={styles.cardNote}>
                    These are the people in your circle. They can see your
                    location only while your sharing is on.
                  </p>
                </>
              ) : (
                <p className={styles.cardNote}>
                  <strong>No one.</strong> Your sharing is off, so your location
                  is private right now.
                </p>
              )}
            </section>

            <div className={styles.statGrid}>
              <div className={styles.stat}>
                <MapPin size={18} className={styles.statIcon} />
                <span className={styles.statValue}>{data.locations.total}</span>
                <span className={styles.statLabel}>location records stored</span>
              </div>
              <div className={styles.stat}>
                <Clock size={18} className={styles.statIcon} />
                <span className={styles.statValue}>
                  {data.locations.retentionDays}d
                </span>
                <span className={styles.statLabel}>auto-deleted after</span>
              </div>
              <div className={styles.stat}>
                <Users size={18} className={styles.statIcon} />
                <span className={styles.statValue}>
                  {data.circle ? data.circle.memberCount : 0}
                </span>
                <span className={styles.statLabel}>people in your circle</span>
              </div>
            </div>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Account</h2>
              <dl className={styles.detailList}>
                <div>
                  <dt>Name</dt>
                  <dd>{data.account.displayName}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{data.account.email}</dd>
                </div>
                <div>
                  <dt>Joined</dt>
                  <dd>{fmt(data.account.joinedAt)}</dd>
                </div>
                <div>
                  <dt>Circle</dt>
                  <dd>{data.circle ? data.circle.name : "None yet"}</dd>
                </div>
                <div>
                  <dt>Oldest location</dt>
                  <dd>{fmt(data.locations.oldest)}</dd>
                </div>
                <div>
                  <dt>Newest location</dt>
                  <dd>{fmt(data.locations.newest)}</dd>
                </div>
              </dl>
            </section>

            <section className={styles.actions}>
              <Button variant="outline" onClick={handleExport}>
                <Download size={16} /> Export my data
              </Button>

              {confirmingDelete ? (
                <div className={styles.confirmRow}>
                  <span className={styles.confirmText}>
                    Delete all {data.locations.total} of your location records?
                    This can't be undone.
                  </span>
                  <div className={styles.confirmButtons}>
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
                      {purge.isPending ? (
                        <>
                          <Spinner size="sm" /> Deleting…
                        </>
                      ) : (
                        "Yes, delete it all"
                      )}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  variant="destructive"
                  onClick={() => setConfirmingDelete(true)}
                  disabled={data.locations.total === 0}
                >
                  <Trash2 size={16} /> Delete my location history
                </Button>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
