'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Calculator, Info, TrendingDown } from 'lucide-react';

function usd(n: number): string {
  return `$${Math.max(0, Math.round(n)).toLocaleString('en-US')}`;
}

export function DeliveryCommissionCalculator() {
  const [ticket, setTicket] = useState(15);
  const [orders, setOrders] = useState(120);
  const [commission, setCommission] = useState(25);
  const [plan, setPlan] = useState<'normal' | 'premium'>('normal');

  const data = useMemo(() => {
    const planCost = plan === 'normal' ? 10 : 25;
    const revenue = ticket * orders;
    const perOrder = ticket * (commission / 100);
    const monthlyCommission = revenue * (commission / 100);
    const annualCommission = monthlyCommission * 12;
    const savingsMonthly = monthlyCommission - planCost;
    const savingsAnnual = annualCommission - planCost * 12;
    const keepingApp = revenue - monthlyCommission;
    const keepingQbite = revenue - planCost;
    return { planCost, revenue, perOrder, monthlyCommission, annualCommission, savingsMonthly, savingsAnnual, keepingApp, keepingQbite };
  }, [ticket, orders, commission, plan]);

  const maxBar = Math.max(data.monthlyCommission, data.planCost, 1);
  const appBarWidth = Math.max(4, Math.round((data.monthlyCommission / maxBar) * 100));
  const qbiteBarWidth = Math.max(4, Math.round((data.planCost / maxBar) * 100));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:gap-8" data-testid="commission-calculator">
      {/* Controles */}
      <div className="rounded-[28px] border border-line bg-card p-5 shadow-sm sm:p-7">
        <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-accent">
          <Calculator className="h-4 w-4" aria-hidden />
          Tus números
        </p>

        <div className="mt-6 space-y-8">
          <div>
            <div className="flex items-end justify-between gap-3">
              <label htmlFor="calc-ticket" className="label mb-0">
                Ticket promedio por pedido
              </label>
              <span className="font-display text-2xl leading-none text-ink tabular-nums">{usd(ticket)}</span>
            </div>
            <input
              id="calc-ticket"
              type="range"
              min={5}
              max={100}
              step={1}
              value={ticket}
              onChange={(e) => setTicket(Number(e.target.value))}
              className="mt-4 h-2 w-full cursor-pointer accent-[#C93C16]"
            />
            <div className="mt-1.5 flex justify-between text-[11px] font-semibold text-muted">
              <span>$5</span>
              <span>$100</span>
            </div>
          </div>

          <div>
            <div className="flex items-end justify-between gap-3">
              <label htmlFor="calc-orders" className="label mb-0">
                Pedidos al mes
              </label>
              <span className="font-display text-2xl leading-none text-ink tabular-nums">{orders}</span>
            </div>
            <input
              id="calc-orders"
              type="range"
              min={10}
              max={1000}
              step={10}
              value={orders}
              onChange={(e) => setOrders(Number(e.target.value))}
              className="mt-4 h-2 w-full cursor-pointer accent-[#C93C16]"
            />
            <div className="mt-1.5 flex justify-between text-[11px] font-semibold text-muted">
              <span>10</span>
              <span>1.000</span>
            </div>
          </div>

          <div>
            <div className="flex items-end justify-between gap-3">
              <label htmlFor="calc-commission" className="label mb-0">
                Comisión de la app de delivery
              </label>
              <span className="font-display text-2xl leading-none text-ink tabular-nums">{commission} %</span>
            </div>
            <input
              id="calc-commission"
              type="range"
              min={5}
              max={40}
              step={1}
              value={commission}
              onChange={(e) => setCommission(Number(e.target.value))}
              className="mt-4 h-2 w-full cursor-pointer accent-[#C93C16]"
            />
            <div className="mt-1.5 flex justify-between text-[11px] font-semibold text-muted">
              <span>5 %</span>
              <span>40 %</span>
            </div>
          </div>

          <div>
            <p className="label">Plan de Qbite que usarías</p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'normal', name: 'Normal', price: '$10 / mes', detail: 'Hasta 60 productos, panel y QR PNG' },
                  { id: 'premium', name: 'Premium', price: '$25 / mes', detail: '3 menús, analíticas, equipo y más' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlan(p.id)}
                  aria-pressed={plan === p.id}
                  className={`rounded-2xl border px-4 py-3 text-left transition-all ${
                    plan === p.id ? 'border-accent bg-accent-soft/60 shadow-sm' : 'border-line bg-card hover:border-accent/40'
                  }`}
                >
                  <span className="block text-sm font-black text-ink">{p.name}</span>
                  <span className="mt-0.5 block text-xs font-extrabold text-accent">{p.price}</span>
                  <span className="mt-1 block text-[11px] font-semibold leading-snug text-muted">{p.detail}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Resultados */}
      <div className="flex flex-col gap-4">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-ink via-[#2A1A12] to-[#1B110D] p-6 text-paper shadow-xl sm:p-8">
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-accent/25 blur-3xl" />
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-gold">Tu comparación mensual</p>
          {data.savingsMonthly > 0 ? (
            <>
              <p className="mt-4 font-display text-5xl leading-none tracking-tight sm:text-6xl">{usd(data.savingsMonthly)}</p>
              <p className="mt-2 text-sm font-semibold text-paper/80">
                es lo que te quedarías cada mes usando Qbite en lugar de pagar el {commission} % por pedido.
              </p>
            </>
          ) : (
            <>
              <p className="mt-4 font-display text-4xl leading-tight tracking-tight">Tu volumen aún es bajo</p>
              <p className="mt-2 text-sm font-semibold text-paper/80">
                Con estos números, la comisión por pedido ({usd(data.monthlyCommission)}/mes) es menor que el plan de
                Qbite ({usd(data.planCost)}/mes). Empieza con el plan Free y pasa a un plan de pago cuando vendas más.
              </p>
            </>
          )}

          <div className="mt-7 space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-paper/75">Lo que pagas en comisiones a la app</span>
                <span className="tabular-nums">{usd(data.monthlyCommission)} / mes</span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-[#FF8A5B] to-[#FF5A2E] transition-all duration-500" style={{ width: `${appBarWidth}%` }} />
              </div>
              <p className="mt-1.5 text-[11px] font-semibold text-paper/55">
                {usd(data.perOrder)} por pedido · {usd(data.annualCommission)} al año
              </p>
            </div>
            <div>
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-paper/75">Plan {plan === 'normal' ? 'Normal' : 'Premium'} de Qbite</span>
                <span className="tabular-nums">{usd(data.planCost)} / mes</span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-[#F1C56A] to-[#E8B25C] transition-all duration-500" style={{ width: `${qbiteBarWidth}%` }} />
              </div>
              <p className="mt-1.5 text-[11px] font-semibold text-paper/55">
                0 % de comisión por pedido · {usd(data.planCost * 12)} al año
              </p>
            </div>
          </div>

          <div className="mt-7 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <TrendingDown className="h-5 w-5 shrink-0 text-gold" aria-hidden />
            <p className="text-xs font-semibold leading-relaxed text-paper/85">
              Con {orders} pedidos de {usd(ticket)} al mes te quedarías con{' '}
              <strong className="font-extrabold text-paper">{usd(data.keepingQbite)}</strong> de ingresos usando Qbite, frente a{' '}
              <strong className="font-extrabold text-paper">{usd(data.keepingApp)}</strong> si pagas el {commission} % de comisión.
            </p>
          </div>

          <Link
            href="/login"
            className="btn-primary btn-lg mt-6 w-full justify-center sm:w-auto"
          >
            Crear mi menú gratis
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-card px-4 py-3.5 text-xs leading-relaxed text-ink-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
          <p>
            Cálculo estimado y redondeado. Las apps de delivery también pueden traerte clientes nuevos; Qbite es tu canal
            directo para pedidos por WhatsApp, sin comisiones por venta. Puedes usar los dos a la vez.
          </p>
        </div>
      </div>
    </div>
  );
}
