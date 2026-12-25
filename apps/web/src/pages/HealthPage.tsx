import { DietSection } from './DietSection';
import { GoalsSection } from './GoalsSection';
import { WeightSection } from './WeightSection';

export function HealthPage() {
  return (
    <div className="page">
      <h1>Health</h1>
      <DietSection />
      <WeightSection />
      <GoalsSection />
    </div>
  );
}
