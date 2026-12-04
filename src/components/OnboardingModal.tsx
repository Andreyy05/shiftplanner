import { useState } from 'react';
import { CalendarCheck2, Clock, Sparkles, Wallet } from 'lucide-react';
import { ShiftPreset } from '../types/shift';
import { Button } from './ios/Button';
import { Card } from './ios/Card';
import { GroupedList } from './ios/GroupedList';
import { ListRow } from './ios/ListRow';
import { triggerHaptic } from './ios/haptics';

interface OnboardingModalProps {
  isOpen: boolean;
  hourlyRate: number;
  presets: ShiftPreset[];
  onChangeHourlyRate: (rate: number) => void;
  onFinish: (addFirstShiftPreset?: ShiftPreset) => void;
}

export function OnboardingModal({
  isOpen,
  hourlyRate,
  presets,
  onChangeHourlyRate,
  onFinish
}: OnboardingModalProps) {
  const [step, setStep] = useState(0);
  const [selectedPresetId, setSelectedPresetId] = useState(presets[0]?.id ?? '');

  if (!isOpen) return null;

  const selectedPreset = presets.find((p) => p.id === selectedPresetId) ?? presets[0];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-4 animate-ios-fade">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Rychlé nastavení"
        className="w-full max-w-md rounded-ios-sheet bg-ios-bg p-5 space-y-5 ios-card-shadow animate-ios-sheet-up"
        style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
      >
        {/* Progress Dots & Skip */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === step ? 'w-6 bg-ios-blue' : 'w-1.5 bg-ios-fill'
                }`}
              />
            ))}
          </div>
          <Button variant="plain" onClick={() => onFinish()}>
            Přeskočit
          </Button>
        </div>

        {step === 0 && (
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-ios-blue/15 text-ios-blue flex items-center justify-center">
              <Wallet className="w-6 h-6" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-ios-title-2 text-ios-label">1. Hodinová sazba</h2>
              <p className="text-ios-subhead text-ios-secondary mt-1">
                Nastavte si základní hodinovou mzdu pro orientační výpočet výplaty.
              </p>
            </div>
            <GroupedList>
              <ListRow
                label="Hodinová sazba (Kč/h)"
                rightControl={
                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={hourlyRate}
                    onChange={(e) => onChangeHourlyRate(Math.max(0, Number(e.target.value)))}
                    className="w-24 bg-ios-fill rounded-lg px-2.5 py-1.5 text-right text-ios-body font-semibold text-ios-label"
                  />
                }
              />
            </GroupedList>
            <Button
              variant="primary"
              className="w-full"
              onClick={() => {
                triggerHaptic(8);
                setStep(1);
              }}
            >
              Pokračovat
            </Button>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-ios-orange/15 text-ios-orange flex items-center justify-center">
              <Clock className="w-6 h-6" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-ios-title-2 text-ios-label">2. Výchozí směna</h2>
              <p className="text-ios-subhead text-ios-secondary mt-1">
                Kterou šablonu budete používat nejčastěji? Později ji můžete upravit.
              </p>
            </div>
            <div className="space-y-2">
              {presets.slice(0, 4).map((p) => {
                const active = p.id === selectedPreset?.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic(6);
                      setSelectedPresetId(p.id);
                    }}
                    className={`w-full min-h-[48px] rounded-ios-row px-4 py-2.5 flex items-center justify-between text-left transition ${
                      active
                        ? 'bg-ios-blue text-white'
                        : 'bg-ios-card ios-card-shadow text-ios-label'
                    }`}
                  >
                    <span className="text-ios-subhead font-semibold">{p.name}</span>
                    <span className={`text-ios-caption ${active ? 'text-white/80' : 'text-ios-secondary'}`}>
                      {p.startTime}–{p.endTime}
                    </span>
                  </button>
                );
              })}
            </div>
            <Button
              variant="primary"
              className="w-full"
              onClick={() => {
                triggerHaptic(8);
                setStep(2);
              }}
            >
              Pokračovat
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-ios-green/15 text-ios-green flex items-center justify-center">
              <CalendarCheck2 className="w-6 h-6" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-ios-title-2 text-ios-label">3. Přidejte první směnu</h2>
              <p className="text-ios-subhead text-ios-secondary mt-1">
                Klepnutím přidáte směnu na dnešní den, nebo můžete začít s prázdným kalendářem.
              </p>
            </div>
            {selectedPreset && (
              <Card className="p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-ios-blue" />
                  <span className="text-ios-subhead font-semibold">{selectedPreset.name}</span>
                </div>
                <span className="text-ios-footnote text-ios-secondary">Dnes</span>
              </Card>
            )}
            <div className="space-y-2">
              <Button
                variant="primary"
                className="w-full"
                onClick={() => onFinish(selectedPreset)}
              >
                Přidat první směnu na dnes
              </Button>
              <Button variant="tinted" className="w-full" onClick={() => onFinish()}>
                Začít v kalendáři
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}