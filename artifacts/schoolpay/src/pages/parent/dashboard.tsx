import { useAuth } from "@/contexts/AuthContext";
import { useGetParentStudents, getGetParentStudentsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCFA, formatDate } from "@/lib/format";
import { GraduationCap, CreditCard, ChevronRight, AlertCircle } from "lucide-react";
import { Link } from "wouter";

export default function ParentDashboard() {
  const { user } = useAuth();
  
  const { data: students, isLoading } = useGetParentStudents({
    query: {
      queryKey: getGetParentStudentsQueryKey()
    }
  });

  const getTotalOwed = () => {
    return students?.reduce((sum, s) => sum + s.balance, 0) || 0;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "paid": return "text-primary border-primary bg-primary/10";
      case "partial": return "text-amber-600 border-amber-600 bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400";
      case "unpaid": return "text-destructive border-destructive bg-destructive/10";
      default: return "";
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Welcome back, {user?.name}</h2>
        <p className="text-muted-foreground mt-1">View your children's fee status and make payments.</p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <div className="grid md:grid-cols-2 gap-4">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      ) : (
        <>
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Total Outstanding Balance</p>
                <div className={`text-4xl font-bold ${getTotalOwed() > 0 ? 'text-destructive' : 'text-primary'}`}>
                  {formatCFA(getTotalOwed())}
                </div>
              </div>
              <Button size="lg" className="w-full sm:w-auto" asChild disabled={getTotalOwed() === 0}>
                <Link href={getTotalOwed() > 0 ? "/parent/pay" : "#"}>
                  Make a Payment <ChevronRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <h3 className="text-xl font-bold mt-8 mb-4">Your Children</h3>
          
          {students?.length === 0 ? (
             <Card>
               <CardContent className="flex flex-col items-center justify-center p-12 text-center">
                 <GraduationCap className="h-12 w-12 text-muted-foreground mb-4 opacity-50" />
                 <h3 className="text-lg font-medium">No children found</h3>
                 <p className="text-muted-foreground mt-2 max-w-md">
                   Your account hasn't been linked to any students yet. Please contact the school administration to link your profile.
                 </p>
               </CardContent>
             </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {students?.map((student) => (
                <Card key={student.id} className="overflow-hidden flex flex-col">
                  <div className={`h-2 w-full ${student.balance > 0 ? 'bg-destructive' : 'bg-primary'}`} />
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-xl">{student.firstName} {student.lastName}</CardTitle>
                        <CardDescription className="mt-1 flex items-center gap-2">
                          <Badge variant="outline">{student.classLevel}</Badge>
                          <span>ID: {student.id.toString().padStart(4, '0')}</span>
                        </CardDescription>
                      </div>
                      <div className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(student.paymentStatus)}`}>
                        {student.paymentStatus.toUpperCase()}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 pb-4">
                    <div className="mt-4 space-y-3">
                      <div className="flex justify-between text-sm border-b border-border pb-2">
                        <span className="text-muted-foreground">Total Fees for Year</span>
                        <span className="font-medium">{formatCFA(student.totalOwed)}</span>
                      </div>
                      <div className="flex justify-between text-sm border-b border-border pb-2">
                        <span className="text-muted-foreground">Amount Paid</span>
                        <span className="font-medium text-primary">{formatCFA(student.totalPaid)}</span>
                      </div>
                      <div className="flex justify-between text-sm font-medium pt-1">
                        <span>Balance Due</span>
                        <span className={student.balance > 0 ? "text-destructive" : ""}>
                          {formatCFA(student.balance)}
                        </span>
                      </div>
                    </div>

                    {student.balance > 0 && (
                      <div className="mt-4 flex items-start gap-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 p-2 rounded">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <p>There are outstanding fees that require your attention.</p>
                      </div>
                    )}
                  </CardContent>
                  <CardFooter className="pt-0 border-t border-border mt-auto">
                    <Button variant="ghost" className="w-full mt-4 justify-between" asChild>
                      <Link href={`/parent/payments?studentId=${student.id}`}>
                        View Payment History <ChevronRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
