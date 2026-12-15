import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { todayISO } from '@/lib/datetime';

// The "additions & edits since" day for the book, kept in BookSetting between visits.
// Until one is chosen it starts from the date on the title page of the last book.
export default function useChangesSince() {
  const [since, setSince] = useState('');
  const [settingId, setSettingId] = useState(null);

  useEffect(() => {
    base44.entities.BookSetting.list('-created_date', 1)
      .then((rows) => {
        const row = rows?.[0];
        setSettingId(row?.id || null);
        setSince(row?.changes_since || row?.print_date || todayISO(-30));
      })
      .catch(() => setSince(todayISO(-30)));
  }, []);

  const save = async (day) => {
    if (!day) return;
    setSince(day);
    if (settingId) {
      await base44.entities.BookSetting.update(settingId, { changes_since: day });
    } else {
      const created = await base44.entities.BookSetting.create({ changes_since: day });
      setSettingId(created.id);
    }
  };

  return [since, save];
}
