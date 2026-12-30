import { getMembers, getTodayCheckIn, insertAttendance, nextAttendanceId } from '../db';

export async function markAttendance(memberIds: string[], date: string) {
  if (!Array.isArray(memberIds) || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || date > new Date().toISOString().slice(0, 10)) {
    return { status: 400, body: { error: 'Choose a valid attendance date up to today' } };
  }
  const members = await getMembers();
  const inserted: string[] = [];
  const skipped: string[] = [];
  for (const id of [...new Set(memberIds)]) {
    const member = members.find(m => m.id === id);
    if (!member || member.isInactive || member.startDate > date || member.expiryDate < date || await getTodayCheckIn(id, date)) {
      skipped.push(id); continue;
    }
    await insertAttendance({
      id: await nextAttendanceId(), memberId: id, memberName: member.name, date,
      time: new Date().toTimeString().split(' ')[0], checkInMethod: 'Manual',
    });
    inserted.push(id);
  }
  return { status: 200, body: { inserted, skipped } };
}
