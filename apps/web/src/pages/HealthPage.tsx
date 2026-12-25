import { HEART, foodsOn, today, totalOf } from '@homebase/core';
import { Pixels } from '../Pixels';
import { useData } from '../store';
import { DietSection } from './DietSection';
import { WeightSection } from './WeightSection';

function Title() {
  const { foods, dietTarget } = useData();
  const { kcal } = totalOf(foodsOn(foods, today()));
  const left = (dietTarget?.kcal ?? 0) - kcal;
  return (
    <header className="health-title">
      <Pixels art={HEART} size={5} />
      <div>
        <h1>HEALTH</h1>
        <p>{dietTarget?.kcal ? `${Math.abs(left).toLocaleString()} kcal ${left >= 0 ? 'left' : 'over'} today` : `${kcal.toLocaleString()} kcal today`}</p>
      </div>
    </header>
  );
}

export function HealthPage() {
  return (
    <div className="page">
      <Title />
      <DietSection />
      <WeightSection />
    </div>
  );
}
