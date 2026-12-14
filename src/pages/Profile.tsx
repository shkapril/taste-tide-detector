import { useT, countryName } from '@/lib/i18n';
import { openExternal } from '@/lib/external';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Share2, Link as LinkIcon, Download, MessageCircle, Check, BarChart3 } from 'lucide-react';
import { toPng } from 'html-to-image';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import ResultsChart from '@/components/ResultsChart';
import HexRadarChart from '@/components/HexRadarChart';
import TasteComparison from '@/components/TasteComparison';
import { getCharacter } from '@/data/tasteCharacters';
import { ingredientLabel } from '@/data/foodIngredients';
import chefImage from '@/assets/chef.webp';
import type { TasteVector7 } from '@/data/foodDataset';
import type { EatingStyle } from '@/data/allergens';
import ProfileAccount from '@/components/ProfileAccount';

const Profile = () => {
  const t = useT();
  const [isAnalyzing, setIsAnalyzing] = useState(true);
  const navigate = useNavigate();
  const [, refreshProfile] = useState(0);

  useEffect(() => { window.scrollTo(0, 0); }, []);
  useEffect(() => {
    const timer = setTimeout(() => setIsAnalyzing(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  // Load saved taste DNA
  const saved = JSON.parse(localStorage.getItem('tasteDNA') || 'null');
  const uxScores: Record<string, number> | null = saved?.uxScores || null;
  const internalMean: TasteVector7 | null = saved?.internalMean || null;
  const character = internalMean ? getCharacter(internalMean) : null;
  const hasResults = !!uxScores;

  // Load saved dietary preferences
  const prefs = JSON.parse(localStorage.getItem('tastePreferences') || 'null');
  const savedEatingStyle: EatingStyle | null = prefs?.eatingStyle || null;
  const savedBlocked: string[] = prefs?.blockedIngredients || [];
  const hasPreferences = !!savedEatingStyle || savedBlocked.length > 0;

  const styleLabel: Record<EatingStyle, string> = {
    'all-good': 'All Good',
    vegetarian: 'Vegetarian',
    vegan: 'Vegan',
    pescatarian: 'Pescatarian',
  };

  const [searchParams] = useSearchParams();
  const [shareOpen, setShareOpen] = useState(false);
  useEffect(() => {
    if (!isAnalyzing && searchParams.get('share') === '1' && hasResults) setShareOpen(true);
  }, [isAnalyzing]); // eslint-disable-line react-hooks/exhaustive-deps
  const [infoOpen, setInfoOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const shareCardRef = useRef<HTMLDivElement>(null);

  const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const shareText = character
    ? `🧬 My Taste DNA: ${character.emoji} ${character.name} — Discover yours at ${shareUrl}`
    : `Discover your Taste DNA at ${shareUrl}`;

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast({ title: t('Link copied!') });
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadImage = async () => {
    setSharing(true);
    try {
      const img = await makeImageFile();
      if (!img) return;
      downloadDataUrl(img.dataUrl);
      toast({ title: t('Image downloaded') });
    } catch {
      toast({ title: t('Could not download image'), variant: 'destructive' });
    } finally {
      setSharing(false);
    }
  };

  const [sharing, setSharing] = useState(false);
  const fileName = `taste-dna-${character?.name?.replace(/\s+/g, '-').toLowerCase() || 'profile'}.png`;

  const makeImageFile = async (): Promise<{ file: File; dataUrl: string } | null> => {
    const card = shareCardRef.current;
    if (!card) return null;
    await document.fonts.ready;
    await Promise.all(Array.from(card.querySelectorAll('img')).map(image => image.decode()));
    const dataUrl = await toPng(card, { pixelRatio: 2 });
    const blob = await (await fetch(dataUrl)).blob();
    return { file: new File([blob], fileName, { type: 'image/png' }), dataUrl };
  };

  const downloadDataUrl = (dataUrl: string) => {
    const link = document.createElement('a');
    link.download = fileName;
    link.href = dataUrl;
    link.click();
  };

  // Export only the dedicated character/radar card, never the private profile details.
  const shareImageTo = async (app: 'kakao' | 'whatsapp' | 'instagram') => {
    setSharing(true);
    try {
      const img = await makeImageFile();
      if (!img) return;
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [img.file] })) {
        try {
          await nav.share({ files: [img.file], text: shareText });
          return;
        } catch (e) {
          if ((e as Error).name === 'AbortError') return;
        }
      }
      downloadDataUrl(img.dataUrl);
      if (app === 'whatsapp') {
        openExternal(`https://wa.me/?text=${encodeURIComponent(shareText)}`);
        toast({ title: t('Image saved — attach it in WhatsApp') });
      } else if (app === 'kakao') {
        navigator.clipboard?.writeText(shareText).catch(() => {});
        toast({ title: t('Image saved — attach it in KakaoTalk') });
      } else {
        toast({ title: t('Image saved — open Instagram on your phone to post it') });
      }
    } catch {
      toast({ title: t('Could not create image'), variant: 'destructive' });
    } finally {
      setSharing(false);
    }
  };

  const handleShare = () => setShareOpen(true);

  return (
    <AnimatePresence mode="wait">
      {isAnalyzing ? (
        <motion.div
          key="analyzing"
          className="fixed inset-0 h-[100dvh] flex flex-col items-center justify-end overflow-hidden md:relative md:inset-auto md:h-auto md:min-h-screen"
          style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.4 }}
        >
          <motion.img
            src={chefImage}
            alt={t("Chef analyzing")}
            className="absolute -inset-[10px] w-[calc(100%+20px)] max-w-none h-[calc(100%+20px)] object-cover md:relative md:inset-auto md:w-full md:h-auto md:max-w-md md:object-contain drop-shadow-2xl"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          />
          <div className="absolute top-1/4 left-0 right-0 flex flex-col items-center">
            <motion.h2
              className="text-3xl font-display font-bold text-white/90 mb-4 tracking-wide"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              {t("Loading Profile...")}
            </motion.h2>
            <div className="flex gap-2">
              {[0, 1, 2].map(i => (
                <motion.div
                  key={i}
                  className="w-2.5 h-2.5 rounded-full bg-white/70"
                  animate={{ scale: [1, 1.4, 1], opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.2 }}
                />
              ))}
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="profile"
          className="min-h-screen bg-background flex flex-col"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Header */}
          <header className="px-6 pt-8 pb-4">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" className="rounded-full" onClick={() => navigate('/')}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <h1 className="text-2xl font-display tracking-tight text-foreground">
                {t("Your Taste DNA")}
              </h1>
            </div>
          </header>

          <div className="flex-1 px-6 py-4 space-y-6">
            <ProfileAccount onRestore={() => refreshProfile(value => value + 1)} />
            <div className="bg-background space-y-6 rounded-2xl">
              {/* Character Card */}
              <motion.div
                className="rounded-2xl p-8 text-center"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
              {hasResults && character ? (
                <>
                  {character.image ? (
                    <motion.img
                      src={character.image}
                      alt={character.name}
                      className="w-48 h-48 mx-auto mb-4 rounded-2xl object-cover shadow-lg"
                      animate={{ scale: [1, 1.03, 1] }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  ) : (
                    <motion.div
                      className="text-6xl mb-4"
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      {character.emoji}
                    </motion.div>
                  )}
                  <h2 className="text-3xl font-display font-bold text-foreground mb-2">
                    {countryName(character.name)}
                  </h2>
                  <p className="text-muted-foreground leading-relaxed max-w-xs mx-auto">
                    {t(character.description)}
                  </p>
                </>
              ) : (
                <>
                  <motion.div
                    className="text-6xl mb-4"
                    animate={{ scale: [1, 1.1, 1], rotate: [0, 5, -5, 0] }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    🧬
                  </motion.div>
                  <h2 className="text-2xl font-display font-bold text-foreground mb-2">
                    {t("Discover Your Taste DNA")}
                  </h2>
                  <p className="text-muted-foreground leading-relaxed max-w-xs mx-auto">
                    {t("Take the 8-question taste quiz to reveal your unique flavor profile!")}
                  </p>
                  <Button
                    onClick={() => navigate('/')}
                    size="lg"
                    className="mt-6 w-full h-12 text-base font-medium tracking-wide rounded-full"
                  >
                    {t("Start the Quiz")}
                  </Button>
                </>
              )}
              </motion.div>

              {/* Taste Levels */}
              {hasResults && uxScores && (
                <motion.div
                  className="px-6 pb-6"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <h3 className="text-lg font-display font-semibold text-foreground mb-4">
                    {t("Taste Spectrum")}
                  </h3>
                  <HexRadarChart scores={uxScores} />
                  <div className="mt-8">
                    <ResultsChart scores={uxScores} />
                  </div>
                </motion.div>
              )}

              {/* Dietary Preferences */}
              {hasPreferences && (
                <motion.div
                  className="px-6 pb-6"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <h3 className="text-lg font-display font-semibold text-foreground mb-4">
                    {t("My Dietary Preferences")}
                  </h3>
                  <div className="space-y-3">
                    {savedEatingStyle && (
                      <div className="flex items-center justify-between py-2 border-b border-border/60">
                        <span className="text-sm text-muted-foreground">{t("Eating style")}</span>
                        <span className="text-sm font-medium text-foreground">
                          {t(styleLabel[savedEatingStyle])}
                        </span>
                      </div>
                    )}
                    {savedBlocked.length > 0 && (
                      <div>
                        <span className="text-sm text-muted-foreground block mb-2">
                          {t("Ingredients I avoid")}
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {savedBlocked.map(slug => (
                            <span
                              key={slug}
                              className="inline-flex items-center px-2.5 py-1 rounded-full bg-destructive/10 border border-destructive/30 text-xs font-medium text-destructive"
                            >
                              {ingredientLabel(slug)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </div>
          </div>

          {/* Share Button */}
          <motion.div
            className="px-6 pb-8 pt-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >
            <Button
              onClick={handleShare}
              size="lg"
              className="w-full h-14 text-base font-medium tracking-wide rounded-full"
              disabled={!hasResults}
            >
              <Share2 className="w-5 h-5 mr-2" />
              {t("Share My Taste DNA")}
            </Button>

            <Button
              onClick={() => setInfoOpen(true)}
              size="lg"
              variant="outline"
              className="w-full h-14 mt-3 text-base font-medium tracking-wide rounded-full"
              disabled={!hasResults}
            >
              <BarChart3 className="w-5 h-5 mr-2" />
              {t("More Information")}
            </Button>
            {!hasResults && (
              <p className="text-xs text-muted-foreground text-center mt-3">
                {t("Complete the quiz to share your profile")}
              </p>
            )}
          </motion.div>

          {/* Fixed export canvas stays rendered offscreen, independent of profile layout. */}
          {hasResults && character && uxScores && (
            <div aria-hidden="true" className="fixed -left-[10000px] top-0 pointer-events-none">
              <div
                ref={shareCardRef}
                data-testid="taste-share-card"
                className="w-[480px] h-[854px] bg-background text-foreground flex flex-col items-center px-10 pt-8 pb-6 text-center"
              >
                <h2 className="shrink-0 font-display text-2xl leading-tight tracking-normal mb-5">
                  {t("In your past life,")}<br />{t("were you born in {x}?", { x: countryName(character.name) })}
                </h2>
                {character.image ? (
                  <img src={character.image} alt={character.name} className="shrink-0 w-[344px] h-[344px] object-cover" />
                ) : (
                  <div className="shrink-0 w-[344px] h-[344px] flex items-center justify-center text-8xl">{character.emoji}</div>
                )}
                <HexRadarChart scores={uxScores} size={350} animated={false} />
                <p className="mt-auto text-xs tracking-normal text-muted-foreground">{t("taste-profile.lovable.app")}</p>
              </div>
            </div>
          )}

          {/* Share Dialog */}
          <Dialog open={shareOpen} onOpenChange={setShareOpen}>
            <DialogContent className="sm:max-w-sm rounded-2xl">
              <DialogHeader>
                <DialogTitle className="font-display">{t("Share your Taste DNA")}</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-1 gap-3 pt-2">
                <Button
                  variant="outline"
                  disabled={sharing}
                  onClick={() => shareImageTo('kakao')}
                  className="flex items-center justify-center gap-2 rounded-xl p-4 transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  <span className="text-lg font-bold">K</span>
                  <span className="text-sm font-medium">{t("KakaoTalk")}</span>
                </Button>
                <Button
                  variant="outline"
                  disabled={sharing}
                  onClick={() => shareImageTo('whatsapp')}
                  className="flex items-center justify-center gap-2 rounded-xl p-4"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span className="text-sm font-medium">{t("WhatsApp")}</span>
                </Button>
                <Button
                  variant="outline"
                  disabled={sharing}
                  onClick={() => shareImageTo('instagram')}
                  className="flex items-center justify-center gap-2 rounded-xl p-4"
                >
                  <Share2 className="w-5 h-5" />
                  <span className="text-sm font-medium">{t("Post to Instagram")}</span>
                </Button>
                <Button
                  variant="ghost"
                  disabled={sharing}
                  onClick={handleDownloadImage}
                  className="flex items-center justify-center gap-2 text-sm text-muted-foreground pt-1"
                >
                  <Download className="w-4 h-4" /> {t("Download image")}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Comparison Dialog */}
          <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
            <DialogContent className="sm:max-w-md rounded-2xl max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-display">{t("How you compare")}</DialogTitle>
              </DialogHeader>
              {uxScores && <TasteComparison scores={uxScores} />}
            </DialogContent>
          </Dialog>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Profile;
