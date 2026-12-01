import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { borderWidth, colors, fonts, space } from '../../src/theme';
import { dataService } from '../../src/services/dataService';
import { useToast } from '../../src/context/ToastContext';
import { formatDateLong, formatDateTime, formatMonth, rupiah, rupiahSigned, ymd } from '../../src/utils/format';
import { Button, Card, Chip, Empty, Loading, Screen, StatCard } from '../../src/components/ui';
import ReceiptModal from '../../src/components/ReceiptModal';
import { Text } from '../../src/components/Typography';

const mono = { fontFamily: fonts.mono, fontVariant: ['tabular-nums'] };
const number = (v) => Number(v) || 0;

export default function ReportsScreen() {
  const toast = useToast();
  const [period, setPeriod] = useState('daily'); // 'daily' | 'monthly'
  const [date, setDate] = useState(new Date());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await dataService.reportTransactions({ period, date: ymd(date) }));
    } catch (e) {
      toast.show(e.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [period, date, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const shift = (dir) => {
    const d = new Date(date);
    if (period === 'monthly') d.setMonth(d.getMonth() + dir, 1);
    else d.setDate(d.getDate() + dir);
    setDate(d);
  };

  const label = period === 'monthly' ? formatMonth(date) : formatDateLong(date);
  const summary = data?.summary || {};
  const revenue = number(summary.revenue);
  const cogs = number(summary.cogs);
  const profit = number(summary.profit);
  const items = data?.items || [];
  const topProducts = data?.topProducts || [];

  return (
    <Screen title="Laporan penjualan" subtitle="Penjualan, modal, dan untung berdasarkan tanggal atau bulan.">
      <View style={{ flexDirection: 'row', marginBottom: 12 }}>
        <Chip label="Harian" active={period === 'daily'} onPress={() => setPeriod('daily')} />
        <Chip label="Bulanan" active={period === 'monthly'} onPress={() => setPeriod('monthly')} />
      </View>

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Button small variant="ghost" title="<" onPress={() => shift(-1)} />
        <Text style={{ flex: 1, textAlign: 'center', fontWeight: '800', fontSize: 16, color: colors.text }}>{label}</Text>
        <Button small variant="ghost" title=">" onPress={() => shift(1)} />
        <Button small variant="outline" title="Hari ini" onPress={() => setDate(new Date())} />
      </Card>

      {loading && !data ? (
        <Loading />
      ) : data ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            <View style={{ flex: 1, minWidth: 160 }}>
              <StatCard label="Penjualan" value={rupiah(revenue)} tone="info" />
            </View>
            <View style={{ flex: 1, minWidth: 160 }}>
              <StatCard label="Modal" value={rupiah(cogs)} tone="warn" />
            </View>
            <View style={{ flex: 1, minWidth: 160 }}>
              <StatCard label="Untung" value={rupiahSigned(profit)} tone={profit < 0 ? 'danger' : 'success'} />
            </View>
          </View>

          <Card style={{ paddingVertical: space.md }}>
            <Text style={{ ...mono, fontSize: 12, color: colors.mutedInk }}>
              {number(summary.count)} transaksi · {number(summary.itemsSold)} barang terjual
            </Text>
          </Card>

          {topProducts.length > 0 ? (
            <Card style={{ padding: 0 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: space.lg,
                  paddingTop: space.lg,
                  paddingBottom: space.sm,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '600', color: colors.ink }}>Produk paling menguntungkan</Text>
              </View>
              {topProducts.map((p, i) => (
                <View
                  key={p.productId}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: space.lg,
                    paddingVertical: 10,
                    borderTopWidth: i === 0 ? 0 : borderWidth.hairline,
                    borderColor: colors.hairline,
                  }}
                >
                  <Text style={{ ...mono, width: 22, fontSize: 12, color: colors.mutedInk }}>{i + 1}</Text>
                  <View style={{ flex: 1, paddingRight: space.sm }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '600', color: colors.ink }} numberOfLines={1}>
                      {p.productName}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.mutedInk, marginTop: 1 }}>
                      {number(p.quantity)} terjual · penjualan {rupiah(p.revenue)}
                    </Text>
                  </View>
                  <Text style={{ ...mono, fontSize: 13.5, fontWeight: '600', color: p.profit < 0 ? colors.brick : colors.pine }}>
                    {rupiahSigned(p.profit)}
                  </Text>
                </View>
              ))}
            </Card>
          ) : null}

          <Card style={{ padding: 0 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: space.lg,
                paddingTop: space.lg,
                paddingBottom: space.sm,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.ink }}>Transaksi</Text>
              <Text style={{ fontSize: 12, color: colors.mutedInk }}>{number(summary.count)} nota</Text>
            </View>

            {items.length === 0 ? <Empty text="Tidak ada transaksi pada periode yang dipilih." /> : null}
            {items.map((t) => (
              <Pressable
                key={t.id}
                onPress={() => setSelected(t)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: space.lg,
                  paddingVertical: 12,
                  borderTopWidth: borderWidth.hairline,
                  borderColor: colors.hairline,
                  backgroundColor: pressed ? colors.bg : colors.surface,
                })}
              >
                <View style={{ flex: 1, paddingRight: space.sm }}>
                  <Text style={{ fontWeight: '800', color: colors.text }}>{t.transactionNumber}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12, marginTop: 1 }}>
                    {formatDateTime(t.createdAt)} · {t.user?.name} · {t.details.length} produk
                  </Text>
                  <Text style={{ fontSize: 12, marginTop: 3, color: colors.mutedInk }}>
                    Modal {rupiah(t.cogs)} ·{' '}
                    <Text style={{ color: number(t.profit) < 0 ? colors.brick : colors.pine, fontWeight: '600' }}>
                      Untung {rupiahSigned(t.profit)}
                    </Text>
                  </Text>
                </View>
                <Text style={{ ...mono, fontWeight: '800', color: colors.primary }}>{rupiah(t.totalAmount)}</Text>
                <Text style={{ color: colors.muted, marginLeft: 8 }}>&gt;</Text>
              </Pressable>
            ))}
          </Card>
        </>
      ) : null}

      <ReceiptModal
        visible={!!selected}
        trx={selected}
        onClose={() => setSelected(null)}
        title="Detail Transaksi"
        showProfit
      />
    </Screen>
  );
}
