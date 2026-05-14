
import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ExternalLink, Calendar } from 'lucide-react';

const EntityHeaderCard = ({ title, subtitle, version, publishedDate, externalLink }) => {
  return (
    <Card className="shadow-lg border-border/50 mb-6 bg-card">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-3xl mb-2 text-foreground" style={{ letterSpacing: '-0.02em' }}>
              {title}
            </CardTitle>
            {subtitle && (
              <CardDescription className="text-base text-muted-foreground font-medium max-w-3xl leading-relaxed">
                {subtitle}
              </CardDescription>
            )}
          </div>
          {externalLink && (
            <a
              href={externalLink.startsWith('http') ? externalLink : `https://${externalLink}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 bg-muted rounded-full text-foreground hover:bg-primary hover:text-primary-foreground transition-colors shrink-0 ml-4"
              title="Visit website"
            >
              <ExternalLink className="h-5 w-5" />
            </a>
          )}
        </div>
      </CardHeader>
      {(version || publishedDate) && (
        <CardContent className="pt-0 pb-6 flex flex-wrap items-center gap-3">
          {version && (
            <Badge variant="outline" className="font-mono text-xs text-muted-foreground border-border bg-background">
              v{version}
            </Badge>
          )}
          {publishedDate && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground bg-background/50 inline-flex px-3 py-1 rounded-md border border-border/50">
              <Calendar className="h-3.5 w-3.5" />
              Published: <span className="font-medium text-foreground/80">{new Date(publishedDate).toLocaleString()}</span>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
};

export default EntityHeaderCard;
