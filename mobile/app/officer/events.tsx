import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Calendar,
  Info,
  MapPin,
  RefreshCw,
  ScanLine,
  UserPlus,
  Users,
} from 'lucide-react-native';

import { useAppTheme } from '../../src/context/ThemeContext';
import { useAuth } from '../../src/context/AuthContext';
import {
  fetchAdminEvents,
  fetchOfficerAgencyStaff,
  fetchPublicEvents,
  registerKasirOfficer,
} from '../../src/api/endpoints';
import { EventItem } from '../../src/types';
import { formatEventSchedule } from '../../src/utils/formatters';
import { Header } from '../../src/components/common/Header';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { Input } from '../../src/components/common/Input';
import { Skeleton } from '../../src/components/common/Skeleton';
import { Typography } from '../../src/constants/Typography';

export default function OfficerEventsScreen() {
  const router = useRouter();
  const { colors, brand } = useAppTheme();
  const { user } = useAuth();

  const hasAgency = Boolean(user?.agency_id);
  const isManager = Boolean(user?.is_manager);

  const [events, setEvents] = useState<EventItem[]>([]);
  const [staff, setStaff] = useState<
    Array<{ id: number; name: string; email: string; phone?: string | null; is_manager?: boolean }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Manager kasir form
  const [kasirName, setKasirName] = useState('');
  const [kasirEmail, setKasirEmail] = useState('');
  const [kasirPhone, setKasirPhone] = useState('');
  const [kasirPassword, setKasirPassword] = useState('');
  const [submittingKasir, setSubmittingKasir] = useState(false);
  const [kasirError, setKasirError] = useState<string | null>(null);
  const [kasirSuccess, setKasirSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      if (hasAgency) {
        const [evRes, staffRes] = await Promise.all([
          fetchAdminEvents({ per_page: 20 }),
          fetchOfficerAgencyStaff().catch(() => ({ data: { items: [], agency: null } })),
        ]);
        setEvents(evRes.data?.items || []);
        setStaff(staffRes.data?.items || []);
      } else {
        const res = await fetchPublicEvents({ per_page: 20 });
        setEvents(res.data?.items || []);
        setStaff([]);
      }
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [hasAgency]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleRegisterKasir = async () => {
    if (submittingKasir) return;
    setKasirError(null);
    setKasirSuccess(null);

    const name = kasirName.trim();
    const email = kasirEmail.trim().toLowerCase();
    const phone = kasirPhone.trim();

    if (name.length < 2) {
      setKasirError('Nama petugas minimal 2 karakter.');
      return;
    }
    if (!email || !email.includes('@')) {
      setKasirError('Masukkan email yang valid.');
      return;
    }
    if (kasirPassword.length < 6) {
      setKasirError('Password minimal 6 karakter.');
      return;
    }

    setSubmittingKasir(true);
    try {
      await registerKasirOfficer({
        name,
        email,
        phone: phone || undefined,
        password: kasirPassword,
      });
      setKasirSuccess(`Akun petugas (${email}) berhasil didaftarkan untuk ${user?.agency_name || 'agensi Anda'}.`);
      setKasirName('');
      setKasirEmail('');
      setKasirPhone('');
      setKasirPassword('');
      await loadData();
    } catch (err: any) {
      setKasirError(err?.message || 'Gagal mendaftarkan petugas.');
    } finally {
      setSubmittingKasir(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        showBack
        title={hasAgency ? 'Event & Tim Agensi' : 'Daftar Event Aktif'}
        subtitle={
          hasAgency
            ? user?.agency_name || `Agency #${user?.agency_id}`
            : 'Katalog event publik untuk validasi gate'
        }
        rightAction={
          <TouchableOpacity
            onPress={onRefresh}
            style={[styles.iconBtn, { backgroundColor: colors.surfaceElevated }]}
          >
            <RefreshCw size={17} color={colors.text} />
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={brand.primary} />}
      >
        {/* Notice Banner */}
        <View style={[styles.noticeCard, { backgroundColor: brand.primarySoft, borderColor: brand.primary }]}>
          <Info size={20} color={brand.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[Typography.h4, styles.noticeTitle, { color: colors.text }]}>
              {hasAgency
                ? isManager
                  ? `Manager Agency • ${user?.agency_name || 'Agensi Anda'}`
                  : `Petugas Gate • ${user?.agency_name || 'Agensi Anda'}`
                : 'Katalog Event Operasional Gate'}
            </Text>
            <Text style={[Typography.caption, styles.noticeDesc, { color: colors.textSecondary }]}>
              {hasAgency
                ? isManager
                  ? 'Anda dapat memantau event agensi, membuka scanner gate, serta mendaftarkan petugas gate baru untuk agensi Anda.'
                  : 'Menampilkan daftar event milik agensi tempat Anda ditugaskan untuk validasi tiket gate.'
                : 'Akun petugas ini belum terikat ke agensi tertentu. Seluruh event publik aktif di bawah ini dapat divalidasi oleh petugas gate.'}
            </Text>
          </View>
        </View>

        <Text style={[Typography.h4, styles.sectionTitle, { color: colors.text, marginTop: 14 }]}>
          {hasAgency ? `Event Agensi (${events.length})` : 'Event Aktif Penyelenggara'}
        </Text>

        {loading ? (
          <View style={{ gap: 10 }}>
            <Skeleton width="100%" height={100} borderRadius={20} />
            <Skeleton width="100%" height={100} borderRadius={20} />
          </View>
        ) : events.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center' }}>
              {hasAgency
                ? 'Belum ada event terdaftar untuk agensi ini.'
                : 'Tidak ada event aktif yang terdaftar saat ini.'}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {events.map((ev) => (
              <View
                key={ev.id}
                style={[styles.eventCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={styles.eventHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.eventName, { color: colors.text }]}>{ev.name}</Text>
                    <Text style={[Typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                      {ev.event_type === 'festival' ? 'Festival Musik' : 'Konser Tunggal'}
                    </Text>
                  </View>
                  <Badge
                    label={ev.status.toUpperCase()}
                    variant={ev.status === 'on_sale' || ev.status === 'published' ? 'success' : 'neutral'}
                  />
                </View>

                <View style={[styles.eventMeta, { borderTopColor: colors.border }]}>
                  <View style={styles.metaRow}>
                    <MapPin size={14} color={brand.primary} />
                    <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                      {ev.venue}, {ev.city}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Calendar size={14} color={brand.cyan} />
                    <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                      {formatEventSchedule(ev, { short: true, includeTime: true })}
                    </Text>
                  </View>
                </View>

                <View style={{ marginTop: 12 }}>
                  <Button
                    title="Mulai Scan untuk Event Ini"
                    onPress={() => router.push('/officer/scan' as any)}
                    size="sm"
                    variant="outline"
                    icon={<ScanLine size={14} color={brand.primary} />}
                  />
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Agency Staff List & Manager Kasir Registration */}
        {hasAgency && (
          <View style={[styles.eventCard, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 16 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <Users size={16} color={brand.primary} />
              <Text style={[Typography.h4, { color: colors.text }]}>
                Tim Petugas Agensi ({staff.length})
              </Text>
            </View>
            {staff.map((member) => (
              <View
                key={member.id}
                style={[styles.staffRow, { borderColor: colors.border, backgroundColor: colors.surfaceElevated }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.staffName, { color: colors.text }]}>{member.name}</Text>
                  <Text style={[Typography.caption, { color: colors.textSecondary }]}>{member.email}</Text>
                </View>
                <Badge
                  label={member.is_manager ? 'Manager' : 'Petugas'}
                  variant={member.is_manager ? 'primary' : 'neutral'}
                />
              </View>
            ))}
          </View>
        )}

        {hasAgency && isManager && (
          <View style={[styles.eventCard, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 14 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <UserPlus size={16} color={brand.primary} />
              <Text style={[Typography.h4, { color: colors.text }]}>
                Daftarkan Petugas Gate Baru
              </Text>
            </View>
            <Text style={[Typography.caption, { color: colors.textSecondary, marginBottom: 12 }]}>
              Petugas yang didaftarkan otomatis terhubung ke agensi Anda dan langsung bisa login.
            </Text>

            {kasirError && (
              <View style={[styles.feedbackBox, { backgroundColor: brand.dangerSoft, borderColor: brand.danger }]}>
                <Text style={{ color: brand.danger, fontSize: 12, fontWeight: '700' }}>{kasirError}</Text>
              </View>
            )}
            {kasirSuccess && (
              <View style={[styles.feedbackBox, { backgroundColor: brand.successSoft, borderColor: brand.success }]}>
                <Text style={{ color: brand.success, fontSize: 12, fontWeight: '700' }}>{kasirSuccess}</Text>
              </View>
            )}

            <Input
              label="Nama Petugas *"
              placeholder="Nama lengkap petugas"
              value={kasirName}
              onChangeText={setKasirName}
            />
            <Input
              label="Email *"
              placeholder="gate@agency.com"
              value={kasirEmail}
              onChangeText={setKasirEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Input
              label="No. Telepon (Opsional)"
              placeholder="081234567890"
              value={kasirPhone}
              onChangeText={setKasirPhone}
              keyboardType="phone-pad"
            />
            <Input
              label="Password *"
              placeholder="Minimal 6 karakter"
              value={kasirPassword}
              onChangeText={setKasirPassword}
              secureTextEntry
            />

            <Button
              title={submittingKasir ? 'Mendaftarkan...' : 'Daftarkan Petugas'}
              onPress={handleRegisterKasir}
              loading={submittingKasir}
              disabled={submittingKasir}
              variant="gradient"
              size="md"
              icon={<UserPlus size={15} color="#FFFFFF" />}
              style={{ marginTop: 8 }}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  noticeCard: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
    alignItems: 'flex-start',
  },
  noticeTitle: {
    marginBottom: 4,
  },
  noticeDesc: {
    lineHeight: 18,
  },
  sectionTitle: {
    marginBottom: 10,
  },
  emptyBox: {
    padding: 24,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
  },
  eventCard: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  eventName: {
    fontSize: 15,
    fontWeight: '700',
  },
  eventMeta: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
  },
  staffRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
    gap: 8,
  },
  staffName: {
    fontSize: 13,
    fontWeight: '700',
  },
  feedbackBox: {
    marginBottom: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
});
