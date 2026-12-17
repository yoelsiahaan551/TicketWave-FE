import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  Building2,
  Calendar,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react-native';

import { useAppTheme } from '../../../../src/context/ThemeContext';
import {
  createAgencyOfficerAccount,
  deleteAdminAgency,
  fetchAdminAgencyDetail,
} from '../../../../src/api/endpoints';
import { Agency } from '../../../../src/types';
import { Header } from '../../../../src/components/common/Header';
import { Badge } from '../../../../src/components/common/Badge';
import { Button } from '../../../../src/components/common/Button';
import { Input } from '../../../../src/components/common/Input';
import { Skeleton } from '../../../../src/components/common/Skeleton';
import { Typography } from '../../../../src/constants/Typography';

export default function AdminAgencyDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors, brand } = useAppTheme();

  const [agency, setAgency] = useState<Agency | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const hasLoadedRef = useRef(false);

  // Officer creation form state
  const [officerName, setOfficerName] = useState('');
  const [officerEmail, setOfficerEmail] = useState('');
  const [officerPhone, setOfficerPhone] = useState('');
  const [officerPassword, setOfficerPassword] = useState('');
  const [isManager, setIsManager] = useState(true);
  const [creatingOfficer, setCreatingOfficer] = useState(false);
  const [officerError, setOfficerError] = useState<string | null>(null);
  const [officerSuccess, setOfficerSuccess] = useState<string | null>(null);

  const onRefresh = useCallback(() => {
    if (!id) return;
    setRefreshing(true);
    fetchAdminAgencyDetail(id)
      .then((res) => {
        if (res.data) {
          setAgency(res.data);
          setError(null);
        } else {
          setError('Data agency tidak ditemukan.');
        }
      })
      .catch((err: any) => {
        setError(err?.message || 'Gagal memuat detail agency.');
      })
      .finally(() => {
        setRefreshing(false);
      });
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let ignore = false;
    fetchAdminAgencyDetail(id)
      .then((res) => {
        if (!ignore) {
          if (res.data) {
            setAgency(res.data);
            setError(null);
          } else {
            setError('Data agency tidak ditemukan.');
          }
        }
      })
      .catch((err: any) => {
        if (!ignore) {
          setError(err?.message || 'Gagal memuat detail agency.');
        }
      })
      .finally(() => {
        if (!ignore) {
          hasLoadedRef.current = true;
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      if (!hasLoadedRef.current) return;
      onRefresh();
    }, [onRefresh])
  );

  const handleCreateOfficer = async () => {
    if (!agency || creatingOfficer) return;
    setOfficerError(null);
    setOfficerSuccess(null);

    const name = officerName.trim();
    const email = officerEmail.trim().toLowerCase();
    const phone = officerPhone.trim();

    if (name.length < 2) {
      setOfficerError('Nama petugas minimal 2 karakter.');
      return;
    }
    if (!email || !email.includes('@')) {
      setOfficerError('Masukkan email yang valid.');
      return;
    }
    if (officerPassword.length < 6) {
      setOfficerError('Password minimal 6 karakter.');
      return;
    }
    if (phone && (phone.length < 8 || phone.length > 20)) {
      setOfficerError('Nomor telepon harus 8–20 karakter.');
      return;
    }

    setCreatingOfficer(true);
    try {
      const res = await createAgencyOfficerAccount(agency.id, {
        name,
        email,
        phone: phone || undefined,
        password: officerPassword,
        is_manager: isManager,
      });

      if (res.data?.agency) {
        setAgency(res.data.agency);
      } else {
        onRefresh();
      }

      const roleLabel = isManager ? 'Manager Agency' : 'Petugas Lapangan';
      setOfficerSuccess(`Akun ${roleLabel} (${email}) berhasil dibuat dan siap dipakai login.`);
      setOfficerName('');
      setOfficerEmail('');
      setOfficerPhone('');
      setOfficerPassword('');
    } catch (err: any) {
      setOfficerError(err?.message || 'Gagal membuat akun petugas.');
    } finally {
      setCreatingOfficer(false);
    }
  };

  const performDelete = async () => {
    if (!agency) return;
    setActionError(null);
    try {
      await deleteAdminAgency(agency.id);
      router.replace('/admin/agencies' as any);
    } catch (err: any) {
      const msg = err?.message || 'Agency tidak dapat dihapus.';
      setActionError(msg);
      if (Platform.OS !== 'web') {
        Alert.alert('Gagal Menghapus', msg);
      }
    }
  };

  const handleDelete = () => {
    if (!agency) return;
    if (Platform.OS === 'web') {
      if (
        typeof window !== 'undefined' &&
        !window.confirm(
          `Apakah Anda yakin ingin menghapus agency "${agency.name}"? Agency yang memiliki event terkait tidak dapat dihapus.`
        )
      ) {
        return;
      }
      performDelete();
      return;
    }

    Alert.alert(
      'Hapus Agency',
      `Apakah Anda yakin ingin menghapus agency "${agency.name}"? Agency yang memiliki event terkait tidak dapat dihapus.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => performDelete(),
        },
      ]
    );
  };

  const officers = agency?.officers || (agency?.officer ? [agency.officer] : []);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        showBack
        title="Detail Agency"
        subtitle={agency?.name || 'Informasi promotor'}
        rightAction={
          agency ? (
            <TouchableOpacity
              onPress={() => router.push(`/admin/agency/${agency.id}/edit` as any)}
              style={[styles.editBtn, { backgroundColor: brand.primary }]}
            >
              <Pencil size={16} color="#FFFFFF" />
            </TouchableOpacity>
          ) : undefined
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={brand.primary}
          />
        }
      >
        {loading ? (
          <View style={{ gap: 14 }}>
            <Skeleton width="100%" height={160} borderRadius={24} />
            <Skeleton width="100%" height={200} borderRadius={20} />
          </View>
        ) : error || !agency ? (
          <View style={[styles.centerBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.errorText, { color: brand.danger }]}>{error || 'Agency tidak ditemukan'}</Text>
            <Button
              title="Coba Lagi"
              onPress={onRefresh}
              size="md"
              style={{ marginTop: 12 }}
            />
          </View>
        ) : (
          <>
            {/* Header Identity Card */}
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.topRow}>
                <View style={[styles.logoWrap, { backgroundColor: colors.surfaceElevated }]}>
                  {agency.logo_url ? (
                    <Image source={{ uri: agency.logo_url }} style={styles.logoImg} />
                  ) : (
                    <Building2 size={32} color={brand.primary} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[Typography.h2, styles.name, { color: colors.text }]}>
                    {agency.name}
                  </Text>
                  <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                    ID Agensi: #{agency.id}
                  </Text>
                  <View style={{ marginTop: 6 }}>
                    <Badge
                      label={
                        agency.has_officer_account
                          ? `${officers.length || 1} Akun Officer Terhubung`
                          : 'Belum Ada Akun Officer'
                      }
                      variant={agency.has_officer_account ? 'success' : 'neutral'}
                    />
                  </View>
                </View>
              </View>
            </View>

            {/* Information Grid Card */}
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 14 }]}>
              <Text style={[Typography.h4, styles.sectionTitle, { color: colors.text }]}>
                Informasi Kontak &amp; Operasional
              </Text>

              <View style={styles.infoRow}>
                <UserCheck size={16} color={brand.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={[Typography.caption, { color: colors.textSecondary }]}>Penanggung Jawab (PIC)</Text>
                  <Text style={[styles.valText, { color: colors.text }]}>{agency.pic_name || '—'}</Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <Mail size={16} color={brand.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={[Typography.caption, { color: colors.textSecondary }]}>Email Resmi</Text>
                  <Text style={[styles.valText, { color: colors.text }]}>{agency.email || '—'}</Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <Phone size={16} color={brand.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={[Typography.caption, { color: colors.textSecondary }]}>Nomor Telepon</Text>
                  <Text style={[styles.valText, { color: colors.text }]}>{agency.phone || '—'}</Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <MapPin size={16} color={brand.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={[Typography.caption, { color: colors.textSecondary }]}>Alamat Kantor</Text>
                  <Text style={[styles.valText, { color: colors.text }]}>{agency.address || '—'}</Text>
                </View>
              </View>

              {agency.created_at && (
                <View style={styles.infoRow}>
                  <Calendar size={16} color={brand.cyan} />
                  <View style={{ flex: 1 }}>
                    <Text style={[Typography.caption, { color: colors.textSecondary }]}>Terdaftar Sejak</Text>
                    <Text style={[styles.valText, { color: colors.text }]}>
                      {new Date(agency.created_at).toLocaleDateString('id-ID')}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {/* Officer Accounts List */}
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 14 }]}>
              <View style={styles.sectionHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Users size={17} color={brand.primary} />
                  <Text style={[Typography.h4, { color: colors.text }]}>
                    Akun Petugas Agency ({officers.length})
                  </Text>
                </View>
              </View>

              {officers.length === 0 ? (
                <View style={[styles.emptyOfficerBox, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                  <ShieldCheck size={24} color={colors.textMuted} />
                  <Text style={[Typography.caption, { color: colors.textSecondary, textAlign: 'center', marginTop: 6 }]}>
                    Belum ada akun petugas untuk agency ini. Buat akun petugas di formulir bawah agar bisa login ke portal Officer.
                  </Text>
                </View>
              ) : (
                <View style={{ gap: 10, marginTop: 10 }}>
                  {officers.map((off) => (
                    <View
                      key={off.id}
                      style={[styles.officerItem, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.officerName, { color: colors.text }]}>{off.name}</Text>
                        <Text style={[Typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                          {off.email}{off.phone ? ` • ${off.phone}` : ''}
                        </Text>
                      </View>
                      <Badge
                        label={off.is_manager ? 'Manager' : 'Petugas'}
                        variant={off.is_manager ? 'primary' : 'neutral'}
                      />
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* Create Officer Account Form */}
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 14 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <UserPlus size={17} color={brand.primary} />
                <Text style={[Typography.h4, { color: colors.text }]}>
                  Buat Akun Petugas Baru
                </Text>
              </View>
              <Text style={[Typography.caption, { color: colors.textSecondary, marginBottom: 14 }]}>
                Akun langsung aktif (terverifikasi) dan bisa langsung login di Web maupun Android.
              </Text>

              {officerError && (
                <View style={[styles.feedbackBox, { backgroundColor: brand.dangerSoft, borderColor: brand.danger }]}>
                  <Text style={{ color: brand.danger, fontSize: 12, fontWeight: '700' }}>{officerError}</Text>
                </View>
              )}

              {officerSuccess && (
                <View style={[styles.feedbackBox, { backgroundColor: brand.successSoft, borderColor: brand.success }]}>
                  <Text style={{ color: brand.success, fontSize: 12, fontWeight: '700' }}>{officerSuccess}</Text>
                </View>
              )}

              <Input
                label="Nama Lengkap Petugas *"
                placeholder="Contoh: Raka Pratama"
                value={officerName}
                onChangeText={setOfficerName}
              />

              <Input
                label="Email Login *"
                placeholder="petugas@agency.com"
                value={officerEmail}
                onChangeText={setOfficerEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Input
                label="Nomor Telepon (Opsional)"
                placeholder="081234567890"
                value={officerPhone}
                onChangeText={setOfficerPhone}
                keyboardType="phone-pad"
              />

              <Input
                label="Password Awal *"
                placeholder="Minimal 6 karakter"
                value={officerPassword}
                onChangeText={setOfficerPassword}
                secureTextEntry
              />

              <Text style={[Typography.caption, { color: colors.textSecondary, marginBottom: 8, fontWeight: '600' }]}>
                Hak Akses Petugas
              </Text>
              <View style={styles.roleSwitchRow}>
                <TouchableOpacity
                  onPress={() => setIsManager(true)}
                  style={[
                    styles.roleOption,
                    {
                      borderColor: isManager ? brand.primary : colors.border,
                      backgroundColor: isManager ? brand.primarySoft : colors.surfaceElevated,
                    },
                  ]}
                >
                  <Text style={[styles.roleOptionTitle, { color: isManager ? brand.primary : colors.text }]}>
                    Manager Agency
                  </Text>
                  <Text style={[Typography.caption, { color: colors.textSecondary, fontSize: 10 }]}>
                    Scan, buat event &amp; tambah kasir
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setIsManager(false)}
                  style={[
                    styles.roleOption,
                    {
                      borderColor: !isManager ? brand.primary : colors.border,
                      backgroundColor: !isManager ? brand.primarySoft : colors.surfaceElevated,
                    },
                  ]}
                >
                  <Text style={[styles.roleOptionTitle, { color: !isManager ? brand.primary : colors.text }]}>
                    Petugas Gate
                  </Text>
                  <Text style={[Typography.caption, { color: colors.textSecondary, fontSize: 10 }]}>
                    Khusus scan QR &amp; check-in
                  </Text>
                </TouchableOpacity>
              </View>

              <Button
                title={creatingOfficer ? 'Membuat Akun...' : 'Buat Akun Petugas'}
                onPress={handleCreateOfficer}
                loading={creatingOfficer}
                disabled={creatingOfficer}
                variant="gradient"
                size="md"
                icon={<UserPlus size={16} color="#FFFFFF" />}
                style={{ marginTop: 14 }}
              />
            </View>

            {/* Actions */}
            {actionError && (
              <View style={{ marginTop: 14, padding: 12, borderRadius: 12, backgroundColor: brand.dangerSoft, borderWidth: 1, borderColor: brand.danger }}>
                <Text style={{ color: brand.danger, fontSize: 12, fontWeight: '700' }}>{actionError}</Text>
              </View>
            )}
            <View style={{ marginTop: 20, gap: 10 }}>
              <Button
                title="Edit Profil Agency"
                onPress={() => router.push(`/admin/agency/${agency.id}/edit` as any)}
                variant="primary"
                size="md"
                icon={<Pencil size={16} color="#FFFFFF" />}
              />
              <Button
                title="Hapus Agency"
                onPress={handleDelete}
                variant="outline"
                size="md"
                icon={<Trash2 size={16} color={brand.danger} />}
              />
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  logoWrap: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImg: {
    width: 64,
    height: 64,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
  },
  sectionTitle: {
    marginBottom: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 8,
  },
  valText: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  emptyOfficerBox: {
    marginTop: 10,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  officerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  officerName: {
    fontSize: 14,
    fontWeight: '700',
  },
  feedbackBox: {
    marginBottom: 12,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  roleSwitchRow: {
    flexDirection: 'row',
    gap: 10,
  },
  roleOption: {
    flex: 1,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  roleOptionTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  centerBox: {
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
  },
});
