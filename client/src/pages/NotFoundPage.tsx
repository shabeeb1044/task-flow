import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button, EmptyState } from '@/components/common';

export function NotFoundPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface-white p-6">
      <div className="w-full max-w-md">
        <EmptyState
          title="Page not found"
          description="The page you requested does not exist or has been moved."
          action={
            <Link to="/">
              <Button
                variant="solid"
                theme="gray"
                leftIcon={<ArrowLeft strokeWidth={1.5} className="size-4" />}
              >
                Back to Home
              </Button>
            </Link>
          }
        />
      </div>
    </div>
  );
}

