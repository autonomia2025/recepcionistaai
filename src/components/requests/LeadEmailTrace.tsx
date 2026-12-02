import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { MailCheck, MailX } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const KIND_LABELS: Record<string, string> = {
  new_request: 'Aviso de solicitud nueva',
  assigned: 'Aviso de asignación',
  data_added: 'Aviso de datos nuevos',
};

// Emails the system sent to the team about this request: to whom, when, and
// whether Gmail accepted them. Renders nothing when there are none.
export function LeadEmailTrace({ requestId }: { requestId: string }) {
  const { data: logs } = useQuery({
    queryKey: ['lead-email-trace', requestId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('internal_notification_logs')
        .select('id, notification_type, email_to, status, error_message, created_at')
        .eq('service_request_id', requestId)
        .in('notification_type', Object.keys(KIND_LABELS))
        .order('created_at', { ascending: false })
        .limit(5);
      if (error) throw error;
      return data;
    },
  });

  if (!logs || logs.length === 0) return null;

  return (
    <div className="rounded-lg border bg-card p-4 space-y-2">
      <p className="text-sm font-medium">Avisos por correo al equipo</p>
      <ul className="space-y-2">
        {logs.map(log => {
          const sent = log.status === 'sent';
          const Icon = sent ? MailCheck : MailX;
          return (
            <li key={log.id} className="flex gap-3 text-sm">
              <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${sent ? 'text-primary' : 'text-destructive'}`} />
              <div className="min-w-0">
                <p>{KIND_LABELS[log.notification_type]}{sent ? '' : ': no se pudo enviar'}</p>
                <p className="text-xs text-muted-foreground break-words">
                  {log.email_to} · {format(new Date(log.created_at), "d 'de' MMMM, HH:mm", { locale: es })}
                  {!sent && log.error_message ? ` · ${log.error_message}` : ''}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
