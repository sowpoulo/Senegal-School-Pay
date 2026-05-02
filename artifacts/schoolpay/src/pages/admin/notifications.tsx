import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useListStudents, useSendPaymentReminder, getListStudentsQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCFA } from "@/lib/format";
import { MessageCircle, BellRing, UserCircle, CheckCircle2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function AdminNotifications() {
  const { schoolId } = useAuth();
  const { toast } = useToast();
  
  const [reminderType, setReminderType] = useState<string>("payment_due");
  const [selectedStudents, setSelectedStudents] = useState<number[]>([]);

  // Only fetch unpaid/partial students for reminders by default
  const { data: students, isLoading } = useListStudents(schoolId!, {}, {
    query: {
      enabled: !!schoolId,
      queryKey: getListStudentsQueryKey(schoolId!, {})
    }
  });

  const sendReminderMutation = useSendPaymentReminder();

  const handleSelectAll = (checked: boolean) => {
    if (checked && students) {
      setSelectedStudents(students.filter(s => s.balance > 0 && s.parentPhone).map(s => s.id));
    } else {
      setSelectedStudents([]);
    }
  };

  const handleSelectStudent = (studentId: number, checked: boolean) => {
    if (checked) {
      setSelectedStudents(prev => [...prev, studentId]);
    } else {
      setSelectedStudents(prev => prev.filter(id => id !== studentId));
    }
  };

  const handleSendReminders = async () => {
    if (selectedStudents.length === 0) return;

    try {
      const result = await sendReminderMutation.mutateAsync({
        schoolId: schoolId!,
        data: {
          studentIds: selectedStudents,
          reminderType: reminderType as any
        }
      });

      toast({
        title: "Reminders Sent",
        description: `Successfully sent ${result.sent} messages. ${result.failed > 0 ? `${result.failed} failed.` : ''}`,
      });
      
      setSelectedStudents([]);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error?.data?.message || "Failed to send reminders",
      });
    }
  };

  // Filter students who actually owe money for the default view
  const eligibleStudents = students?.filter(s => s.balance > 0) || [];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Notifications</h2>
        <p className="text-muted-foreground mt-1">Send SMS / WhatsApp payment reminders to parents.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-primary" />
                Message Config
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Reminder Type</label>
                <Select value={reminderType} onValueChange={setReminderType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="payment_due">Upcoming Due Date</SelectItem>
                    <SelectItem value="payment_overdue">Overdue Payment</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="bg-muted p-4 rounded-md text-sm border-l-4 border-primary">
                <p className="font-medium mb-2">Message Preview:</p>
                {reminderType === "payment_due" ? (
                  <p className="text-muted-foreground italic">
                    "Bonjour [Parent], ceci est un rappel que les frais de scolarité de [Montant] pour [Élève] sont bientôt dus. Merci."
                  </p>
                ) : (
                  <p className="text-muted-foreground italic">
                    "URGENT: Bonjour [Parent], les frais de scolarité de [Montant] pour [Élève] sont en retard. Veuillez régulariser le paiement."
                  </p>
                )}
              </div>

              <Button 
                className="w-full mt-4" 
                disabled={selectedStudents.length === 0 || sendReminderMutation.isPending}
                onClick={handleSendReminders}
              >
                <BellRing className="mr-2 h-4 w-4" />
                {sendReminderMutation.isPending 
                  ? "Sending..." 
                  : `Send to ${selectedStudents.length} Parents`}
              </Button>
            </CardContent>
          </Card>
          
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="bg-primary/20 p-2 rounded-full text-primary mt-1">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-medium text-sm mb-1">WhatsApp Integration</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    In production, this feature connects to the WhatsApp Business API to send branded, trackable messages directly to parents' phones.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-2">
          <Card className="h-full">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Select Recipients</CardTitle>
              <CardDescription>
                Parents with outstanding balances and valid phone numbers.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="p-6 space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : eligibleStudents.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px] text-center">
                        <Checkbox 
                          checked={selectedStudents.length === eligibleStudents.filter(s => s.parentPhone).length && eligibleStudents.length > 0}
                          onCheckedChange={handleSelectAll}
                          disabled={eligibleStudents.filter(s => s.parentPhone).length === 0}
                        />
                      </TableHead>
                      <TableHead>Parent & Student</TableHead>
                      <TableHead className="text-right">Balance Due</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {eligibleStudents.map((student) => {
                      const hasPhone = !!student.parentPhone;
                      return (
                        <TableRow key={student.id} className={!hasPhone ? "opacity-50" : ""}>
                          <TableCell className="text-center">
                            <Checkbox 
                              checked={selectedStudents.includes(student.id)}
                              onCheckedChange={(checked) => handleSelectStudent(student.id, checked as boolean)}
                              disabled={!hasPhone}
                            />
                          </TableCell>
                          <TableCell>
                            <div className="font-medium text-sm flex items-center gap-2">
                              {student.parentName || "Unknown Parent"}
                              {!hasPhone && <Badge variant="outline" className="text-[10px]">No Phone</Badge>}
                            </div>
                            <div className="text-xs text-muted-foreground mt-0.5">
                              for {student.firstName} {student.lastName} ({student.classLevel})
                            </div>
                            {hasPhone && (
                              <div className="text-xs text-muted-foreground mt-0.5">
                                {student.parentPhone}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-right font-medium text-destructive">
                            {formatCFA(student.balance)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12 px-4">
                  <CheckCircle2 className="h-12 w-12 mx-auto text-primary opacity-50 mb-3" />
                  <h3 className="text-lg font-medium">All clear!</h3>
                  <p className="text-muted-foreground text-sm mt-1">
                    There are no students with outstanding balances to remind.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
