import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Sparkles, Dumbbell, ShieldAlert, Copy, Check, RefreshCw, Send, Apple, Heart, MessageSquare, Zap, Bot } from 'lucide-react';

export const AiWorkoutTab: React.FC = () => {
  const { data, showToast, userSession, activeBranchId, sessionToken } = useApp();

  const effectiveBranchId =
    userSession?.role === 'super_admin'
      ? activeBranchId
      : userSession?.branchId || 'all';

  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [memberName, setMemberName] = useState<string>('Üye adı');
  const [age, setAge] = useState<number>(32);
  const [height, setHeight] = useState<number>(182);
  const [weight, setWeight] = useState<number>(83);

  // Body Measurements State
  const [bodyFatPercentage, setBodyFatPercentage] = useState<number>(18.5);
  const [muscleMassKg, setMuscleMassKg] = useState<number>(65.0);
  const [armCm, setArmCm] = useState<number>(38);
  const [chestCm, setChestCm] = useState<number>(104);
  const [waistCm, setWaistCm] = useState<number>(88);
  const [hipsCm, setHipsCm] = useState<number>(100);
  const [thighCm, setThighCm] = useState<number>(60);
  const [latestMeasurementDate, setLatestMeasurementDate] = useState<string>('');

  const [goal, setGoal] = useState<string>('Kas kütlesi artırma ve bel/core stabilizasyonu');
  const [healthRestrictions, setHealthRestrictions] = useState<string>('L4-L5 Bel fıtığı hassasiyeti');
  const [branchType, setBranchType] = useState<string>('Fitness');

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedPlan, setGeneratedPlan] = useState<string>('');
  const [generationSource, setGenerationSource] = useState<{
    provider: string;
    model?: string;
    isSimulated: boolean;
  } | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  // Filter members list based on instructor role and branch assignment
  const memberList = data.members.filter((m) => {
    if (userSession.role === 'instructor') {
      return m.instructorId === userSession.instructorId;
    }
    if (effectiveBranchId && effectiveBranchId !== 'all') {
      return m.branchId === effectiveBranchId;
    }
    return true;
  });

  // Auto-fill form when member selected
  const handleSelectMember = (id: string) => {
    setSelectedMemberId(id);
    const m = data.members.find((mem) => mem.id === id);
    if (m) {
      setMemberName(m.fullName);
      setHealthRestrictions(m.healthRestrictions || '');
      setBranchType(m.branchType);

      if (m.birthDate) {
        const birthYear = new Date(m.birthDate).getFullYear();
        if (!isNaN(birthYear) && birthYear > 1900) {
          setAge(new Date().getFullYear() - birthYear);
        }
      }

      // Get latest body measurement if available
      const memberMeas = data.bodyMeasurements
        .filter((bm) => bm.memberId === m.id)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      const latestMeas = memberMeas[0];

      if (latestMeas) {
        setHeight(latestMeas.height || 180);
        setWeight(latestMeas.weight || 80);
        setBodyFatPercentage(latestMeas.bodyFatPercentage || 18);
        setMuscleMassKg(latestMeas.muscleMassKg || 65);
        setArmCm(latestMeas.armCm || 38);
        setChestCm(latestMeas.chestCm || 104);
        setWaistCm(latestMeas.waistCm || 88);
        setHipsCm(latestMeas.hipsCm || 100);
        setThighCm(latestMeas.thighCm || 60);
        setLatestMeasurementDate(latestMeas.date);
      } else {
        setLatestMeasurementDate('');
      }
    }
  };

  // Active Groq AI configuration
  const selectedMember = data.members.find((m) => m.id === selectedMemberId);
  const targetBranchId = selectedMember?.branchId || userSession.branchId;
  const targetBranch = data.branches.find((b) => b.id === targetBranchId);
  const activeModel = targetBranch?.groqModel || data.settings.groqModel || 'llama-3.3-70b-versatile';
  const hasGroqApiKey = Boolean(targetBranch?.groqApiKey?.trim() || data.settings.groqApiKey?.trim());

  // Generate Plan via Express Groq endpoint
  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);
    setGeneratedPlan('');
    setGenerationSource(null);

    try {
      if (hasGroqApiKey) {
        showToast(`🤖 Groq AI (${activeModel}) vücut ölçüm verilerini analiz ederek programı hazırlıyor...`, 'info');
      } else {
        showToast(`⚙️ Groq API anahtarı tanımlı olmadığı için yerel sistem motoru kullanılıyor...`, 'info');
      }

      const token =
        sessionToken ||
        (typeof window !== 'undefined'
          ? sessionStorage.getItem('bk_judo_session_token') || localStorage.getItem('bk_judo_session_token')
          : null);
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/ai/generate-plan', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          memberName,
          age,
          height,
          weight,
          bodyFatPercentage,
          muscleMassKg,
          armCm,
          chestCm,
          waistCm,
          hipsCm,
          thighCm,
          goal,
          healthRestrictions,
          branchType,
          branchId: targetBranchId,
          groqApiKey: targetBranch?.groqApiKey || data.settings.groqApiKey,
          groqModel: activeModel,
        }),
      });

      const json = await res.json();
      if (json.success && json.plan) {
        setGeneratedPlan(json.plan);
        const isSim = Boolean(json.isSimulated);
        setGenerationSource({
          provider: json.provider || (isSim ? 'local_engine' : 'groq'),
          model: json.model || activeModel,
          isSimulated: isSim,
        });

        if (isSim) {
          showToast('ℹ️ Program yerel spor bilimi kural motoru (şablon) ile hazırlandı.', 'info');
        } else {
          showToast(`🎉 4 Haftalık antrenman programı Groq AI (${json.model || activeModel}) ile oluşturuldu!`);
        }
      } else {
        showToast('Plan oluşturma hatası: ' + json.error, 'error');
      }
    } catch (err: any) {
      showToast('Bağlantı hatası: ' + err.message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  // Copy to Clipboard
  const handleCopyPlan = () => {
    navigator.clipboard.writeText(generatedPlan);
    setCopied(true);
    showToast('📋 Program kopyalandı! WhatsApp veya e-posta ile gönderebilirsiniz.');
    setTimeout(() => setCopied(false), 3000);
  };

  // Send Plan via WhatsApp Directly
  const handleSendWhatsapp = () => {
    if (!generatedPlan) {
      showToast('Lütfen önce bir antrenman programı oluşturun.', 'error');
      return;
    }

    const currentMember = data.members.find((m) => m.id === selectedMemberId);
    const phone = currentMember?.phone || '';
    const targetName = currentMember ? currentMember.fullName : memberName;

    if (!phone) {
      showToast(`⚠️ ${targetName} için kayıtlı telefon numarası bulunamadı. Lütfen yukarıdan kayıtlı üye seçiniz.`, 'error');
      return;
    }

    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const messageText = `Sayın ${targetName},\n\nBK Judo Academy Akıllı Asistanı tarafından size özel olarak hazırlanan 4 Haftalık Antrenman & Beslenme Programınız aşağıdadır:\n\n------------------------------\n${generatedPlan}\n------------------------------\n\nKeyifli ve verimli antrenmanlar dileriz! 🥋💪`;

    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}`, '_blank');
    showToast(`🚀 ${targetName} üyemize WhatsApp ile antrenman programı gönderiliyor!`);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 border border-emerald-800/60 p-6 rounded-2xl shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500 text-slate-950 rounded-xl font-bold">
            <Sparkles className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">
              4 Haftalık Akıllı Antrenman & Beslenme Planı Oluşturucu
            </h2>
            <p className="text-xs text-emerald-300">
              Üyenin fiziksel metrikleri ve omurga/eklem sakatlık sınırlamalarına göre otomatik güvenli egzersiz alternasyonlu program üretir.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          {hasGroqApiKey ? (
            <span className="px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 shadow-md bg-emerald-500/20 border-emerald-500/40 text-emerald-300">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              <span>Motor: Groq Cloud LPU™ ({activeModel})</span>
            </span>
          ) : (
            <span className="px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 shadow-md bg-amber-500/20 border-amber-500/40 text-amber-300">
              <Bot className="w-3.5 h-3.5 text-amber-400" />
              <span>Motor: Yerel Sistem Kural Motoru (Şablon)</span>
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Form Column */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-emerald-400" />
              <span>Üye Profil Verileri</span>
            </h3>

            {userSession.role === 'instructor' && (
              <span className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded-full font-bold border border-purple-500/30">
                Eğitmen Yetkili
              </span>
            )}
          </div>

          {userSession.role === 'instructor' && (
            <div className="p-2.5 bg-purple-950/40 border border-purple-800/50 rounded-xl text-[11px] text-purple-300">
              🏋️‍♂️ <strong>Eğitmen Modu:</strong> Yalnızca atandığınız kendi üyelerinize antrenman planı oluşturabilirsiniz.
            </div>
          )}

          {/* Quick Member Selection Dropdown */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Kayıtlı Üyelerden Seçin
            </label>
            <select
              value={selectedMemberId}
              onChange={(e) => handleSelectMember(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">-- Manuel Profil / Seçin ({memberList.length} Üye) --</option>
              {memberList.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.branchType}) - {m.phone}
                </option>
              ))}
            </select>
          </div>

          <form onSubmit={handleGeneratePlan} className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-slate-300 mb-1">Üye Adı Soyadı</label>
              <input
                type="text"
                required
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-medium text-slate-300 mb-1">Yaş</label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-slate-100"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-300 mb-1">Boy (cm)</label>
                <input
                  type="number"
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-slate-100"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-300 mb-1">Kilo (kg)</label>
                <input
                  type="number"
                  value={weight}
                  onChange={(e) => setWeight(Number(e.target.value))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-slate-100"
                />
              </div>
            </div>

            {/* Detailed Body Measurements Block */}
            <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-emerald-400 text-[11px] flex items-center gap-1">
                  <span>📐 Tüm Vücut Ölçüm Verileri</span>
                </span>
                {latestMeasurementDate ? (
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30 font-medium">
                    📅 {latestMeasurementDate}
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-500 italic">
                    Manuel Ölçümler
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <label className="block text-slate-400 mb-0.5">Yağ Oranı (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={bodyFatPercentage}
                    onChange={(e) => setBodyFatPercentage(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-1.5 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-0.5">Kas Kütlesi (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={muscleMassKg}
                    onChange={(e) => setMuscleMassKg(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-1.5 text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div>
                  <label className="block text-slate-400 mb-0.5">Pazu/Kol (cm)</label>
                  <input
                    type="number"
                    value={armCm}
                    onChange={(e) => setArmCm(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-1.5 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-0.5">Göğüs (cm)</label>
                  <input
                    type="number"
                    value={chestCm}
                    onChange={(e) => setChestCm(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-1.5 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-0.5">Bel (cm)</label>
                  <input
                    type="number"
                    value={waistCm}
                    onChange={(e) => setWaistCm(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-1.5 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-0.5">Kalça (cm)</label>
                  <input
                    type="number"
                    value={hipsCm}
                    onChange={(e) => setHipsCm(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-1.5 text-slate-100"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-slate-400 mb-0.5">Uyluk / Bacak (cm)</label>
                  <input
                    type="number"
                    value={thighCm}
                    onChange={(e) => setThighCm(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-1.5 text-slate-100"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-300 mb-1">Branş Disiplini</label>
              <select
                value={branchType}
                onChange={(e) => setBranchType(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
              >
                <option value="Fitness">Fitness & Vücut Geliştirme</option>
                <option value="Pilates">Reformer Pilates Klinik</option>
                <option value="CrossFit">CrossFit & HIIT</option>
                <option value="PT (Özel Ders)">Birebir PT Özel Ders</option>
                <option value="Yoga & Flex">Yoga & Esneklik</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-300 mb-1">Hedef</label>
              <input
                type="text"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                placeholder="Örn: Yağ yakımı, kas kütlesi artırma"
              />
            </div>

            <div>
              <label className="block font-semibold text-amber-400 mb-1 flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Sağlık & Sakatlık Kısıtlamaları</span>
              </label>
              <textarea
                rows={2}
                value={healthRestrictions}
                onChange={(e) => setHealthRestrictions(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-amber-500"
                placeholder="Örn: L4-L5 Bel fıtığı, sol diz menisküs, boyun düzleşmesi..."
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Sistem omurgaya yük bindiren egzersizleri çıkarıp alternatif hareket atayacaktır.
              </p>
            </div>

            <button
              type="submit"
              disabled={isGenerating}
              className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold rounded-xl transition shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 text-xs"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Program Hazırlanıyor...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Akıllı Program Üret</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Output Column */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 mb-4 gap-2">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <span>Oluşturulan 4 Haftalık Plan</span>
                {generatedPlan && (
                  <span className="text-xs bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">
                    Hazır
                  </span>
                )}
              </h3>

              {generatedPlan && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyPlan}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Kopyalandı!' : 'Kopyala'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSendWhatsapp}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-black shadow-lg shadow-emerald-500/20 transition"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>WhatsApp ile Yolla</span>
                  </button>
                </div>
              )}
            </div>

            {/* Plan Display Area */}
            {!generatedPlan && !isGenerating && (
              <div className="text-center py-20 text-slate-400 text-xs space-y-3">
                <Dumbbell className="w-12 h-12 text-slate-700 mx-auto" />
                <p>
                  Lütfen soldaki üye verilerini kontrol edip{' '}
                  <span className="text-emerald-400 font-bold">"Akıllı Program Üret"</span> butonuna tıklayın.
                </p>
              </div>
            )}

            {isGenerating && (
              <div className="text-center py-20 space-y-4">
                <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p className="text-xs text-emerald-400 font-semibold animate-pulse">
                  Akıllı analiz motoru üyenin fiziki şartlarına uygun en güvenli 4 haftalık programı hazırlıyor...
                </p>
              </div>
            )}

            {generatedPlan && (
              <>
                {generationSource?.isSimulated ? (
                  <div className="mb-3 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-2.5 text-xs text-amber-200">
                    <Bot className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-amber-300 flex items-center gap-1.5">
                        <span>⚠️ Groq API anahtarı girilmediği için yerel sistem kural motoru kullanıldı.</span>
                      </p>
                      <p className="text-[11px] text-amber-300/80 mt-0.5">
                        Mevcut program, spor bilimleri şablon kuralları ve üyenin sağlık kısıtlamalarına göre güvenle üretildi. Bulut tabanlı derin yapay zeka analizi için Ayarlar sekmesinden Groq API anahtarınızı tanımlayabilirsiniz.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="mb-3 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-2.5 text-xs text-emerald-200">
                    <Zap className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <span className="font-bold text-emerald-300">⚡ Groq Cloud LPU™ ({generationSource?.model || activeModel}):</span> Program bulut yapay zekası tarafından vücut ölçümleri ve sağlık parametrelerine özel olarak üretildi.
                    </div>
                  </div>
                )}

                <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl text-xs text-slate-200 font-mono whitespace-pre-wrap leading-relaxed max-h-[500px] overflow-y-auto">
                  {generatedPlan}
                </div>
              </>
            )}
          </div>

          {generatedPlan && (
            <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
              <span className="text-[11px]">
                * BK Judo Academy Baş Sensei Akıllı Analiz Sistemi tarafından onaylanmıştır.
              </span>
              <button
                type="button"
                onClick={handleSendWhatsapp}
                className="w-full sm:w-auto px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs transition shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
              >
                <MessageSquare className="w-4 h-4" />
                <span>WhatsApp İle Üyeye Yolla ({selectedMemberId ? data.members.find(m => m.id === selectedMemberId)?.fullName : memberName})</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
