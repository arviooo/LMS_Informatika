import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { api } from '@lms/shared';

import Icon from '../../components/Icon';
import HeaderBar from '../../components/dashboard/HeaderBar';
import { MaterialDetailSkeleton } from '../../components/ui/PageSkeleton';
import { AnimatedVisual, MiniLottie } from '../../components/ui/AnimatedVisuals';

export default function StudentMaterialPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [material, setMaterial] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Progress states
  const [isRead, setIsRead] = useState(false);

  useEffect(() => {
    fetchMaterial();
  }, [id]);

  const fetchMaterial = async () => {
    try {
      const res = await api.get(`/api/student/materials/${id}`);
      setMaterial(res.data);
      if (res.data.student_progress && res.data.student_progress.length > 0) {
        setIsRead(Boolean(res.data.student_progress[0].is_read));
      }
    } catch (e) {
      Swal.fire('Error', 'Gagal memuat materi.', 'error');
      navigate(-1);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <HeaderBar title="Materi Belajar" backUrl="/siswa/materi" />
        <MaterialDetailSkeleton />
      </div>
    );
  }

  if (!material) return null;

  // Step 2 Quiz state
  const hasQuiz = Boolean(material.quiz);
  const attempts = hasQuiz && Array.isArray(material.quiz.attempts) ? material.quiz.attempts : [];
  const isQuizDone = attempts.length > 0;
  const latestAttempt = isQuizDone ? attempts[attempts.length - 1] : null;
  const isQuizPassed = isQuizDone && Boolean(latestAttempt?.is_passed);
  const isQuizFailed = isQuizDone && !isQuizPassed;
  const isQuizLocked = hasQuiz && !isRead && !isQuizDone;

  type StepStatus = 'passed' | 'failed' | 'locked' | 'active';
  interface ModuleStep {
    id: number;
    title: string;
    desc: string;
    icon: string;
    status: StepStatus;
    isQuizStep: boolean;
    onClick: () => void;
  }

  const steps: ModuleStep[] = [
    {
      id: 1,
      title: 'Tahap 1: Pelajari Materi & Video',
      desc: `${material.title} • Estimasi: ${material.estimated_read_time || 5} Menit`,
      icon: 'menu_book',
      status: isRead ? 'passed' : 'active',
      isQuizStep: false,
      onClick: () => navigate(`/siswa/materi/${id}/baca`),
    },
  ];

  if (hasQuiz) {
    steps.push({
      id: 2,
      title: isQuizPassed
        ? 'Tahap 2: Kuis Pemahaman (Tuntas)'
        : isQuizFailed
        ? 'Tahap 2: Kuis Pemahaman (Belum Tuntas)'
        : isQuizLocked
        ? 'Tahap 2: Kuis Pemahaman (Terkunci)'
        : 'Tahap 2: Kerjakan Kuis Latihan',
      desc: isQuizDone
        ? `Sudah dikerjakan • Nilai: ${latestAttempt?.score ?? 0} (${isQuizPassed ? 'Lulus / Tuntas' : 'Belum Tuntas'})`
        : isQuizLocked
        ? 'Selesaikan Tahap 1 (Membaca Materi & Video) terlebih dahulu untuk membuka kuis'
        : 'Uji pemahamanmu tentang materi ini',
      icon: isQuizLocked ? 'lock' : 'quiz',
      status: isQuizPassed
        ? 'passed'
        : isQuizFailed
        ? 'failed'
        : isQuizLocked
        ? 'locked'
        : 'active',
      isQuizStep: true,
      onClick: async () => {
        if (isQuizDone) {
          Swal.fire({
            title: isQuizPassed ? 'Kuis Tuntas!' : 'Kuis Belum Tuntas',
            html: `
              <div style="font-size: 14px; text-align: center; padding: 6px 0;">
                <p style="margin-bottom: 12px; color: #4b5563;">Kamu sudah mengerjakan kuis ini dan tidak dapat mengulang kembali.</p>
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 16px; margin: 12px 0;">
                  <p style="font-size: 12px; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;">Nilai Akhir Kuis</p>
                  <p style="font-size: 38px; font-weight: 900; color: ${isQuizPassed ? '#15803d' : '#dc2626'}; margin: 4px 0;">${latestAttempt?.score ?? 0}</p>
                  <span style="display: inline-block; padding: 4px 14px; border-radius: 9999px; font-size: 12px; font-weight: 700; ${isQuizPassed ? 'background: #dcfce7; color: #15803d;' : 'background: #fee2e2; color: #b91c1c;'}">
                    ${isQuizPassed ? 'LULUS (TUNTAS)' : 'BELUM TUNTAS'}
                  </span>
                </div>
              </div>
            `,
            icon: isQuizPassed ? 'success' : 'warning',
            confirmButtonText: 'Tutup',
            confirmButtonColor: isQuizPassed ? '#15803d' : '#dc2626',
          });
          return;
        }

        if (isQuizLocked) {
          const result = await Swal.fire({
            title: 'Tahap 2 Masih Terkunci 🔒',
            html: `
              <div style="font-size: 14px; color: #334155; line-height: 1.6;">
                <p style="margin-bottom: 10px;">
                  Kamu harus menyelesaikan <b>Tahap 1 (Membaca Materi &amp; Menonton Video)</b> terlebih dahulu sebelum dapat mengerjakan Kuis.
                </p>
                <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 10px 12px; font-size: 12px; color: #92400e; font-weight: 600;">
                  Buka materi, pelajari isinya, lalu centang <b>"Saya Telah Memahami Materi Ini"</b> agar kuis otomatis terbuka.
                </div>
              </div>
            `,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Buka Tahap 1 Sekarang',
            cancelButtonText: 'Tutup',
            confirmButtonColor: '#2563eb',
            cancelButtonColor: '#64748b',
          });
          if (result.isConfirmed) {
            navigate(`/siswa/materi/${id}/baca`);
          }
          return;
        }

        navigate(`/siswa/materi/${id}/kuis`);
      },
    });
  }

  const totalSteps = steps.length;
  const passedSteps = steps.filter((s) => s.status === 'passed').length;
  const progressPercent = Math.round((passedSteps / totalSteps) * 100);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF8] selection:bg-amber-200">
      <HeaderBar title="Modul Pembelajaran" backUrl="/dashboard" />

      {/* Main Content */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-5 py-6 pb-24 flex flex-col gap-6">
        {/* Title Section */}
        <div className="p-5 rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-sky-500 text-white shadow-lg shadow-blue-500/15 relative overflow-hidden flex items-center justify-between gap-4">
          <div className="absolute -top-8 -right-8 w-28 h-28 bg-amber-300/25 rounded-full blur-xl pointer-events-none" />
          <div className="relative z-10 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-300 text-slate-950 text-[11px] font-black uppercase tracking-wider mb-2">
              <AnimatedVisual type="book" className="w-3.5 h-3.5" />
              <span>{material.topic?.title || 'Materi Informatika'}</span>
            </div>
            <h1 className="text-2xl font-black text-white leading-tight">
              {material.title}
            </h1>
          </div>
          <div className="w-16 h-16 rounded-2xl bg-white/95 shadow-sm flex items-center justify-center shrink-0 p-1 relative z-10">
            <MiniLottie name="materi" className="w-14 h-14" />
          </div>
        </div>

        {/* Progress Card */}
        <div className={`rounded-3xl p-5 shadow-sm border-2 flex flex-col gap-3 ${
          isQuizFailed
            ? 'bg-gradient-to-br from-rose-50/90 via-white to-orange-50/80 border-rose-200/80'
            : 'bg-gradient-to-br from-amber-50/90 via-white to-orange-50/80 border-amber-200/80'
        }`}>
          <div className="flex justify-between items-center">
            <span className={`font-black flex items-center gap-1.5 ${isQuizFailed ? 'text-rose-950' : 'text-amber-950'}`}>
              <AnimatedVisual type="target" className="w-4 h-4" />
              <span>Progres Ketuntasan Modul</span>
            </span>
            <span className={`px-3 py-0.5 rounded-full text-white text-xs font-black ${
              isQuizFailed
                ? 'bg-gradient-to-r from-rose-500 to-orange-500'
                : progressPercent === 100
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600'
                : 'bg-gradient-to-r from-orange-500 to-amber-500'
            }`}>
              {progressPercent}%
            </span>
          </div>
          <div className={`w-full h-3 rounded-full overflow-hidden border ${isQuizFailed ? 'bg-rose-100 border-rose-200' : 'bg-amber-100 border-amber-200'}`}>
            <div
              className={`h-full rounded-full transition-all duration-1000 ease-out ${
                isQuizFailed
                  ? 'bg-gradient-to-r from-rose-500 to-orange-500'
                  : progressPercent === 100
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                  : 'bg-gradient-to-r from-orange-500 via-amber-500 to-sky-500'
              }`}
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>
          <p className={`text-xs font-bold ${isQuizFailed ? 'text-rose-900/80' : 'text-amber-900/80'}`}>
            {isQuizFailed
              ? 'Materi sudah dipelajari, namun hasil kuis belum mencapai KKM (Belum Tuntas).'
              : `${passedSteps} dari ${totalSteps} tahap aktivitas telah dituntaskan.`}
          </p>
        </div>

        {/* Activity List */}
        <div className="flex flex-col gap-0 mt-1">
          <h2 className="text-base font-black text-blue-950 mb-5 flex items-center gap-1.5">
            <AnimatedVisual type="sparkles" className="w-4 h-4" />
            <span>Tahapan Aktivitas Belajar</span>
          </h2>

          {steps.map((step, index) => {
            const isLast = index === steps.length - 1;
            const isPassed = step.status === 'passed';
            const isFailed = step.status === 'failed';
            const isLocked = step.status === 'locked';

            return (
              <div key={step.id} className="flex gap-4 min-h-[84px]">
                {/* Timeline Line & Dot */}
                <div className="flex flex-col items-center">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 z-10 transition-colors shadow-sm ${
                    isPassed
                      ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white'
                      : isFailed
                      ? 'bg-gradient-to-br from-rose-500 to-red-600 text-white'
                      : isLocked
                      ? 'bg-slate-300 text-slate-600'
                      : step.isQuizStep
                      ? 'bg-gradient-to-br from-orange-500 to-amber-500 text-white'
                      : 'bg-gradient-to-br from-sky-500 to-blue-600 text-white'
                  }`}>
                    {isPassed ? (
                      <Icon name="check" className="text-[18px]" />
                    ) : isFailed ? (
                      <Icon name="warning" className="text-[18px]" />
                    ) : isLocked ? (
                      <Icon name="lock" className="text-[17px]" />
                    ) : (
                      <span className="text-sm font-black">{step.id}</span>
                    )}
                  </div>
                  {!isLast && (
                    <div className={`w-1 h-full flex-1 my-2 rounded-full transition-colors ${
                      isPassed ? 'bg-emerald-400' : 'bg-slate-200'
                    }`}></div>
                  )}
                </div>

                {/* Content Card */}
                <div className="flex-1 min-w-0 pb-6">
                  <div
                    onClick={step.onClick}
                    className={`relative overflow-hidden rounded-3xl p-4.5 shadow-sm border-2 cursor-pointer transition-all min-h-[76px] flex items-center ${
                      isLocked
                        ? 'bg-slate-100/95 border-dashed border-slate-300 hover:border-slate-400'
                        : isPassed
                        ? 'bg-gradient-to-r from-emerald-50/90 via-white to-teal-50/70 border-emerald-300 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98]'
                        : isFailed
                        ? 'bg-gradient-to-r from-rose-50/95 via-white to-orange-50/70 border-rose-300 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98]'
                        : step.isQuizStep
                        ? 'bg-gradient-to-r from-amber-50/90 via-white to-orange-50/80 border-amber-300 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98]'
                        : 'bg-gradient-to-r from-sky-50/90 via-white to-indigo-50/70 border-sky-300 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98]'
                    }`}
                  >
                    <div className={`flex items-center gap-3.5 sm:gap-4 w-full ${isLocked ? 'blur-[1.5px] opacity-50 select-none pointer-events-none' : ''}`}>
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${
                        isLocked
                          ? 'bg-slate-200 text-slate-500 border border-slate-300'
                          : isPassed
                          ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                          : isFailed
                          ? 'bg-rose-100 text-rose-700 border border-rose-300'
                          : step.isQuizStep
                          ? 'bg-orange-100 text-orange-700 border border-orange-300'
                          : 'bg-sky-100 text-sky-700 border border-sky-300'
                      }`}>
                        <Icon name={isFailed ? 'warning' : step.icon} className="text-[22px]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className={`text-base font-black truncate ${
                          isFailed ? 'text-rose-950' : isLocked ? 'text-slate-600' : 'text-slate-900'
                        }`}>
                          {step.title}
                        </h3>
                        <p className={`text-xs font-semibold mt-0.5 ${isFailed ? 'text-rose-700' : 'text-slate-600'}`}>
                          {step.desc}
                        </p>
                      </div>

                      {/* Status Badge */}
                      <div className="hidden sm:block shrink-0 ml-2">
                        {isPassed ? (
                          <span className="px-3 py-1 bg-emerald-500 text-white text-xs font-black rounded-full shadow-2xs">
                            Tuntas ✓
                          </span>
                        ) : isFailed ? (
                          <span className="px-3 py-1 bg-rose-600 text-white text-xs font-black rounded-full shadow-2xs">
                            Belum Tuntas
                          </span>
                        ) : !isLocked ? (
                          <span className={`px-3 py-1 text-white text-xs font-black rounded-full shadow-2xs ${
                            step.isQuizStep ? 'bg-gradient-to-r from-orange-500 to-amber-500' : 'bg-gradient-to-r from-sky-500 to-blue-600'
                          }`}>
                            Mulai →
                          </span>
                        ) : null}
                      </div>

                      {!isLocked && (
                        <Icon name="chevron_right" className="text-slate-500 block sm:hidden" />
                      )}
                    </div>

                    {/* Locked Overlay Banner (Gembok + Blur Jelas) */}
                    {isLocked && (
                      <div className="absolute inset-0 z-10 flex items-center justify-center p-3 bg-slate-900/5">
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-800/90 text-white text-xs font-extrabold shadow-md border border-slate-700">
                          <Icon name="lock" className="text-[16px] text-amber-300 shrink-0" />
                          <span>Terkunci • Selesaikan Tahap 1 Dulu</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
