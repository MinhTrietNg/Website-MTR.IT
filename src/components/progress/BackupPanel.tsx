import { useId, useRef, useState, type ChangeEvent } from 'react';
import { getRoadmap } from '@/content';
import { setTopicDone } from '@/lib/progress';
import {
  BACKUP_MAX_BYTES,
  backupFileName,
  describeImport,
  legacyTopicsToAdd,
} from '@/lib/progressSummary';
import {
  BackupError,
  StoreSchemaError,
  exportBackup,
  importBackup,
  type LocalStore,
} from '@/lib/store';

interface BackupPanelProps {
  store: LocalStore | null;
  /** Tập chủ đề đã học hiện có của một chuyên đề. */
  doneOf: (subjectId: string) => ReadonlySet<string>;
  onChange: () => void;
}

type Message = { tone: 'ok' | 'error'; text: string } | null;

/** Lỗi khi khôi phục, viết lại thành câu dễ hiểu. */
function importErrorText(err: unknown): string {
  if (err instanceof BackupError) {
    const hint = 'Hãy chọn đúng tệp đã tải từ trang này.';
    return `Không khôi phục được: ${err.message} ${hint}`;
  }
  if (err instanceof StoreSchemaError) {
    return 'Không khôi phục được: dữ liệu trên máy do phiên bản mới hơn của trang ghi.';
  }
  return 'Không khôi phục được: không đọc hoặc không ghi được dữ liệu trên máy này.';
}

/** Sao lưu ra tệp JSON và khôi phục (hợp nhất) từ tệp. */
export default function BackupPanel({ store, doneOf, onChange }: BackupPanelProps) {
  const uid = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<Message>(null);
  const [busy, setBusy] = useState(false);

  const fail = (text: string) => setMessage({ tone: 'error', text });

  const download = () => {
    if (!store) {
      fail('Trình duyệt đang chặn lưu trữ nên chưa có gì để tải.');
      return;
    }
    try {
      const json = JSON.stringify(exportBackup(store), null, 2);
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = backupFileName(new Date());
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage({ tone: 'ok', text: 'Đã tạo tệp sao lưu; hãy cất ở nơi an toàn.' });
    } catch {
      fail('Không tạo được tệp sao lưu trên trình duyệt này.');
    }
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    // Xóa lựa chọn để chọn lại cùng tệp vẫn kích hoạt sự kiện.
    input.value = '';
    if (!file) return;
    if (!store) {
      fail('Trình duyệt đang chặn lưu trữ nên không khôi phục được.');
      return;
    }
    if (file.size > BACKUP_MAX_BYTES) {
      fail('Tệp quá lớn (trên 5 MB), không phải tệp sao lưu của trang.');
      return;
    }
    setBusy(true);
    try {
      const text = await file.text();
      const report = importBackup(store, text);
      const toAdd = legacyTopicsToAdd(report.legacyProgress.done, doneOf, (s, t) =>
        getRoadmap(s).topics.some((m) => m.id === t),
      );
      for (const t of toAdd) setTopicDone(t.subjectId, t.topicId, true);
      setMessage({ tone: 'ok', text: describeImport(report, toAdd.length) });
      onChange();
    } catch (err) {
      fail(importErrorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pp-backup">
      <p className="pp-note">
        Dữ liệu chỉ nằm trên máy và trình duyệt này; xóa dữ liệu duyệt web hay đổi
        máy sẽ mất, nên hãy tải bản sao lưu định kỳ.
      </p>
      <div className="pp-actions">
        <button type="button" className="pp-btn pp-btn--primary" onClick={download}>
          Tải bản sao lưu
        </button>
        <button
          type="button"
          className="pp-btn"
          disabled={busy}
          aria-describedby={`${uid}-hint`}
          onClick={() => fileRef.current?.click()}
        >
          {busy ? 'Đang khôi phục…' : 'Khôi phục từ tệp'}
        </button>
        <input
          ref={fileRef}
          id={`${uid}-file`}
          type="file"
          accept=".json,application/json"
          className="visually-hidden"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => void onFile(e)}
        />
      </div>
      <p id={`${uid}-hint`} className="pp-hint">
        Khôi phục sẽ gộp với dữ liệu hiện có, không xóa gì trên máy này.
      </p>
      <div role="status" aria-live="polite">
        {message?.tone === 'ok' && <p className="pp-ok">{message.text}</p>}
      </div>
      <div role="alert">
        {message?.tone === 'error' && <p className="pp-error">{message.text}</p>}
      </div>
    </div>
  );
}
