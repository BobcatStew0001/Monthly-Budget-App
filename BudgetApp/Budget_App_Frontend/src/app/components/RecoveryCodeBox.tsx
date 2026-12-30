import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from './ui/button';

// Shows a new recovery code. The app can never show it again, so it has to be saved now.
export function RecoveryCodeBox({ code }: { code: string }) {
  const [isCopied, setIsCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setIsCopied(true);
    } catch {
      setIsCopied(false); // The code can still be selected and copied by hand.
    }
  };

  return (
    <div className="space-y-3">
      <p className="select-all rounded-lg border border-primary bg-input-background px-4 py-3 text-center font-mono text-lg font-bold tracking-wider">
        {code}
      </p>
      <Button type="button" variant="outline" className="w-full" onClick={copy}>
        {isCopied ? <Check /> : <Copy />}
        {isCopied ? 'Copied' : 'Copy code'}
      </Button>
      <p className="text-sm text-muted-foreground">
        Write this down and keep it somewhere safe. It's the only way back in if you forget your password,
        it works once, and it won't be shown again.
      </p>
    </div>
  );
}
