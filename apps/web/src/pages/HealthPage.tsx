import { DietSection } from './DietSection';
import { WeightSection } from './WeightSection';

export function HealthPage() {
  return (
    <div className="page">
      <h1>Health</h1>
      <DietSection />
      <WeightSection />
    </div>
  );
}
