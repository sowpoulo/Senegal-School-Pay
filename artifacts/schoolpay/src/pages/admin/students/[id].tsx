import { useParams } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useGetStudent, useUpdateStudent, useDeleteStudent, getGetStudentQueryKey, getListStudentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, UserCircle, Phone, Mail, Calendar, GraduationCap, CreditCard, Trash2 } from "lucide-react";
import { Link, useLocation } from "wouter";
import { formatCFA, formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function StudentDetail() {
  const params = useParams();
  const studentId = parseInt(params.id || "0", 10);
  const [, setLocation] = useLocation();
  const { schoolId } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: student, isLoading } = useGetStudent(studentId, {
    query: {
      enabled: !!schoolId && !!studentId,
      queryKey: getGetStudentQueryKey(studentId, { schoolId }) // Assuming this matches the signature
    },
    request: {
      headers: {
        'x-school-id': schoolId?.toString() || ''
      }
    }
  });

  const deleteStudentMutation = useDeleteStudent();

  const handleDelete = async () => {
    try {
      await deleteStudentMutation.mutateAsync({
        studentId
      });
      queryClient.invalidateQueries({ queryKey: getListStudentsQueryKey(schoolId!) });
      toast({
        title: "Student deleted",
        description: "The student has been successfully removed.",
      });
      setLocation("/admin/students");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error?.data?.message || "Failed to delete student",
      });
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "paid": return "default";
      case "partial": return "secondary";
      case "unpaid": return "destructive";
      default: return "outline";
    }
  };

  if (isLoading || !student) {
    return <StudentDetailSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/admin/students">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-foreground">
              {student.firstName} {student.lastName}
            </h2>
            <p className="text-muted-foreground mt-1 flex items-center gap-2">
              <Badge variant="outline">{student.classLevel}</Badge>
              <span>ID: {student.id.toString().padStart(4, '0')}</span>
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="icon">
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete the student
                  and all associated payment records.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction 
                  onClick={handleDelete} 
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  disabled={deleteStudentMutation.isPending}
                >
                  {deleteStudentMutation.isPending ? "Deleting..." : "Delete"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Profile Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 text-sm">
                <UserCircle className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium w-24">Status:</span>
                <Badge variant={student.status === "active" ? "default" : "secondary"}>
                  {student.status}
                </Badge>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium w-24">Enrolled:</span>
                <span>{formatDate(student.enrollmentDate)}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <GraduationCap className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium w-24">Class:</span>
                <span>{student.classLevel}</span>
              </div>
              {student.dateOfBirth && (
                <div className="flex items-center gap-3 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium w-24">DOB:</span>
                  <span>{formatDate(student.dateOfBirth)}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Parent/Guardian</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 text-sm">
                <UserCircle className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium w-24">Name:</span>
                <span>{student.parentName || "Not provided"}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium w-24">Phone:</span>
                <span>{student.parentPhone || "Not provided"}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium w-24">Email:</span>
                <span className="truncate">{student.parentEmail || "Not provided"}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Financial Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-muted/50 p-4 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Total Owed</p>
                  <p className="text-xl font-bold">{formatCFA(student.totalOwed)}</p>
                </div>
                <div className="bg-primary/10 p-4 rounded-lg">
                  <p className="text-xs text-primary/80 mb-1">Total Paid</p>
                  <p className="text-xl font-bold text-primary">{formatCFA(student.totalPaid)}</p>
                </div>
                <div className={`p-4 rounded-lg ${student.balance > 0 ? 'bg-destructive/10' : 'bg-muted/50'}`}>
                  <p className={`text-xs mb-1 ${student.balance > 0 ? 'text-destructive/80' : 'text-muted-foreground'}`}>
                    Balance Due
                  </p>
                  <p className={`text-xl font-bold ${student.balance > 0 ? 'text-destructive' : 'text-foreground'}`}>
                    {formatCFA(student.balance)}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-medium text-sm">Assigned Fees</h3>
                {student.fees.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No fees assigned to this student.</p>
                ) : (
                  <div className="border border-border rounded-md">
                    <Table>
                      <TableHeader className="bg-muted/50">
                        <TableRow>
                          <TableHead>Fee Name</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {student.fees.map((fee) => (
                          <TableRow key={fee.id}>
                            <TableCell className="font-medium">{fee.name}</TableCell>
                            <TableCell className="capitalize">{fee.type}</TableCell>
                            <TableCell className="text-right">{formatCFA(fee.amount)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Payment History</CardTitle>
            </CardHeader>
            <CardContent>
              {student.recentPayments.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <CreditCard className="h-8 w-8 mx-auto mb-3 opacity-50" />
                  <p>No payments recorded yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {student.recentPayments.map((payment) => (
                    <div key={payment.id} className="flex items-center justify-between border-b border-border last:border-0 pb-4 last:pb-0">
                      <div className="space-y-1">
                        <p className="font-medium text-sm">
                          {formatCFA(payment.amount)}
                        </p>
                        <p className="text-xs text-muted-foreground flex items-center gap-2">
                          <span>{formatDate(payment.paidAt || payment.createdAt)}</span>
                          <span>•</span>
                          <span className="capitalize">{payment.method?.replace('_', ' ') || 'Unknown method'}</span>
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge variant={getStatusBadgeVariant(payment.status)} className="text-[10px] h-5">
                          {payment.status}
                        </Badge>
                        {payment.month && (
                          <span className="text-[10px] text-muted-foreground uppercase">{payment.month}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StudentDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-10 w-10" />
        <div>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-5 w-32 mt-2" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-6">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
        <div className="md:col-span-2 space-y-6">
          <Skeleton className="h-[400px] w-full" />
          <Skeleton className="h-[300px] w-full" />
        </div>
      </div>
    </div>
  );
}
