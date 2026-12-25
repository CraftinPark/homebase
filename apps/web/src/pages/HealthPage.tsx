import { GoalsSection } from './GoalsSection';
import { WeightSection } from './WeightSection';

export function HealthPage() {
  return (
    <div className="page">
      <h1>Health</h1>
      <WeightSection />
      <GoalsSection />
    </div>
  );
}
