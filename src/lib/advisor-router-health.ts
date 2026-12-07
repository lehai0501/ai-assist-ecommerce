// Process-local bulkhead and cooldown: failing AI must not queue shoppers.
export class AdvisorRouterHealth {
  private active = 0;
  private failures = 0;
  private blockedUntil = 0;
  private probing = false;
  private generation = 0;

  acquire(now = Date.now()): ((healthy: boolean | null) => void) | null {
    if (now < this.blockedUntil || this.probing || this.active >= 2) return null;
    const probe = this.blockedUntil > 0;
    const generation = this.generation;
    if (probe) this.probing = true;
    this.active++;
    let released = false;
    return (healthy) => {
      if (released) return;
      released = true;
      this.active--;
      if (generation !== this.generation) return;
      if (probe) this.probing = false;
      if (healthy === null) return;
      if (healthy) {
        this.failures = 0;
        this.blockedUntil = 0;
      } else if (probe || ++this.failures >= 2) {
        this.blockedUntil = Date.now() + 30_000;
        this.generation++;
      }
    };
  }
}

export const advisorRouterHealth = new AdvisorRouterHealth();
