import { useT, useLang } from '@/lib/i18n';
import { dishName } from '@/lib/dishNamesKo';
import { motion } from 'framer-motion';

interface SwipeCardProps {
  optionA: { name: string; image: string; note?: string };
  optionB: { name: string; image: string; note?: string };
  onChoose: (option: 'A' | 'B') => void;
  isTop: boolean;
}

const SwipeCard = ({ optionA, optionB, onChoose, isTop }: SwipeCardProps) => {
  const t = useT();
  const lang = useLang();
  const handleChooseA = () => {
    if (!isTop) return;
    onChoose('A');
  };

  const handleChooseB = () => {
    if (!isTop) return;
    onChoose('B');
  };

  return (
    <motion.div
      className="absolute w-full"
      initial={{ scale: isTop ? 1 : 0.95, y: isTop ? 0 : 10, opacity: isTop ? 1 : 0.5 }}
      animate={{ scale: isTop ? 1 : 0.95, y: isTop ? 0 : 10, opacity: isTop ? 1 : 0.5 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.3 } }}
    >
      <div className="relative overflow-hidden rounded-2xl card-shadow bg-card">
        <div className="bg-accent/30 px-4 py-3 text-center">
          <span className="text-sm font-medium text-primary uppercase tracking-wider">
            {t("Tap your preference")}
          </span>
        </div>

        <div className="relative flex">
          {/* Option A (Left) */}
          <motion.button
            onClick={handleChooseA}
            disabled={!isTop}
            className="relative w-1/2 aspect-square overflow-hidden border-r border-border/50 focus:outline-none group"
            whileHover={isTop ? { scale: 1.02 } : {}}
            whileTap={isTop ? { scale: 0.98 } : {}}
          >
            {optionA.image ? <img
              src={optionA.image}
              alt={dishName(optionA.name, lang)}
              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
              draggable={false}
            /> : <div className="absolute inset-0 bg-primary/90" />}
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-foreground/20 to-transparent" />
            <div className="absolute inset-0 bg-success/0 group-hover:bg-success/20 transition-colors duration-200" />
            <div className={optionA.image ? "absolute bottom-0 left-0 right-0 p-3" : "absolute inset-0 flex flex-col items-center justify-center p-8"}>
              <h3 className="font-sans text-base font-medium text-white text-center leading-tight">
                {dishName(optionA.name, lang)}
              </h3>
              {optionA.note && (
                <p className="mt-1 text-[11px] font-light leading-snug text-white/80 text-center">
                  {t(optionA.note)}
                </p>
              )}
            </div>
          </motion.button>

          {/* VS Badge */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none">
            <div className="bg-card border-2 border-primary rounded-full w-12 h-12 flex items-center justify-center shadow-lg">
              <span className="font-display font-bold text-primary text-sm">{t("VS")}</span>
            </div>
          </div>

          {/* Option B (Right) */}
          <motion.button
            onClick={handleChooseB}
            disabled={!isTop}
            className="relative w-1/2 aspect-square overflow-hidden focus:outline-none group"
            whileHover={isTop ? { scale: 1.02 } : {}}
            whileTap={isTop ? { scale: 0.98 } : {}}
          >
            {optionB.image ? <img
              src={optionB.image}
              alt={dishName(optionB.name, lang)}
              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
              draggable={false}
            /> : <div className="absolute inset-0 bg-primary/90" />}
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-foreground/20 to-transparent" />
            <div className="absolute inset-0 bg-success/0 group-hover:bg-success/20 transition-colors duration-200" />
            <div className={optionB.image ? "absolute bottom-0 left-0 right-0 p-3" : "absolute inset-0 flex flex-col items-center justify-center p-8"}>
              <h3 className="font-sans text-base font-medium text-white text-center leading-tight">
                {dishName(optionB.name, lang)}
              </h3>
              {optionB.note && (
                <p className="mt-1 text-[11px] font-light leading-snug text-white/80 text-center">
                  {t(optionB.note)}
                </p>
              )}
            </div>
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
};

export default SwipeCard;
