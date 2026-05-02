import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useGetParentStudents, useInitiatePayment, getGetParentStudentsQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCFA } from "@/lib/format";
import { CreditCard, Smartphone, CheckCircle2, ArrowRight } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export default function ParentPay() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [selectedFeeId, setSelectedFeeId] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<string>("wave");
  const [phoneNumber, setPhoneNumber] = useState<string>("");
  const [step, setStep] = useState<number>(1);
  const [isSuccess, setIsSuccess] = useState(false);

  const { data: students, isLoading } = useGetParentStudents({
    query: {
      queryKey: getGetParentStudentsQueryKey()
    }
  });

  const initiatePaymentMutation = useInitiatePayment();

  const selectedStudent = students?.find(s => s.id.toString() === selectedStudentId);
  const availableFees = selectedStudent?.fees || [];
  const selectedFee = availableFees.find(f => f.id.toString() === selectedFeeId);

  // Auto-select if only one student or fee
  useEffect(() => {
    if (students?.length === 1 && !selectedStudentId) {
      setSelectedStudentId(students[0].id.toString());
    }
  }, [students, selectedStudentId]);

  const handleNextStep = () => {
    if (step === 1 && selectedStudentId && selectedFeeId) {
      setStep(2);
    }
  };

  const handlePay = async () => {
    if (!selectedFeeId || !phoneNumber || !paymentMethod) return;

    try {
      // In a real app, this would hit the actual payment gateway initiation endpoint
      // For the demo, we're using a mock endpoint that simulates the flow
      
      // First create a pending payment record
      // (Assuming the backend creates the payment when initiate is called)
      await initiatePaymentMutation.mutateAsync({
        data: {
          paymentId: parseInt(selectedFeeId), // Mock: using feeId as paymentId for demo
          method: paymentMethod as any,
          phoneNumber
        }
      });
      
      // Simulate successful payment confirmation after a delay
      setIsSuccess(true);
      queryClient.invalidateQueries({ queryKey: getGetParentStudentsQueryKey() });
      
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Payment Failed",
        description: error?.data?.message || "Could not initiate mobile money payment.",
      });
    }
  };

  if (isSuccess) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="w-full max-w-md text-center border-primary/20 bg-primary/5">
          <CardContent className="pt-10 pb-10">
            <CheckCircle2 className="h-20 w-20 mx-auto text-primary mb-6" />
            <h2 className="text-2xl font-bold mb-2">Payment Successful!</h2>
            <p className="text-muted-foreground mb-6">
              Your payment of {formatCFA(selectedFee?.amount || 0)} for {selectedStudent?.firstName} has been processed.
            </p>
            <Button onClick={() => setLocation("/parent/dashboard")} className="w-full">
              Return to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Make a Payment</h2>
        <p className="text-muted-foreground mt-1">Pay school fees securely via Mobile Money.</p>
      </div>

      <div className="flex items-center justify-center mb-8">
        <div className="flex items-center w-full max-w-sm">
          <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm ${step >= 1 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
            1
          </div>
          <div className={`flex-1 h-1 mx-2 ${step >= 2 ? 'bg-primary' : 'bg-muted'}`} />
          <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm ${step >= 2 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
            2
          </div>
        </div>
      </div>

      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Select Details</CardTitle>
            <CardDescription>Choose the student and the fee you wish to pay.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <Label>Select Student</Label>
              <Select value={selectedStudentId} onValueChange={(val) => {
                setSelectedStudentId(val);
                setSelectedFeeId(""); // Reset fee when student changes
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a child" />
                </SelectTrigger>
                <SelectContent>
                  {students?.map(student => (
                    <SelectItem key={student.id} value={student.id.toString()}>
                      {student.firstName} {student.lastName} ({student.classLevel})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedStudentId && (
              <div className="space-y-3 pt-2">
                <Label>Select Fee</Label>
                <Select value={selectedFeeId} onValueChange={setSelectedFeeId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a fee to pay" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableFees.length === 0 ? (
                      <SelectItem value="none" disabled>No pending fees</SelectItem>
                    ) : (
                      availableFees.map(fee => (
                        <SelectItem key={fee.id} value={fee.id.toString()}>
                          {fee.name} - {formatCFA(fee.amount)}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex justify-end border-t border-border pt-6">
            <Button 
              onClick={handleNextStep} 
              disabled={!selectedStudentId || !selectedFeeId}
              className="gap-2"
            >
              Continue to Payment <ArrowRight className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      )}

      {step === 2 && selectedFee && (
        <Card>
          <CardHeader>
            <CardTitle>Payment Method</CardTitle>
            <CardDescription>Complete your payment via Mobile Money.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-muted p-4 rounded-lg flex justify-between items-center">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Amount to Pay</p>
                <p className="text-2xl font-bold">{formatCFA(selectedFee.amount)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium">{selectedStudent?.firstName}</p>
                <p className="text-xs text-muted-foreground">{selectedFee.name}</p>
              </div>
            </div>

            <div className="space-y-4">
              <Label>Select Provider</Label>
              <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="grid grid-cols-2 gap-4">
                <div>
                  <RadioGroupItem value="wave" id="wave" className="peer sr-only" />
                  <Label
                    htmlFor="wave"
                    className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                  >
                    <div className="text-xl font-bold text-blue-500 mb-2 tracking-tighter">WAVE</div>
                    <span>Wave Mobile</span>
                  </Label>
                </div>
                <div>
                  <RadioGroupItem value="orange_money" id="orange" className="peer sr-only" />
                  <Label
                    htmlFor="orange"
                    className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                  >
                    <div className="text-xl font-bold text-orange-500 mb-2 tracking-tighter">ORANGE</div>
                    <span>Orange Money</span>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-3 pt-4 border-t border-border">
              <Label>Mobile Money Phone Number</Label>
              <div className="relative">
                <Smartphone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input 
                  type="tel" 
                  placeholder="77 000 00 00" 
                  className="pl-10 text-lg"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Enter the number registered with your mobile money account. You will receive a prompt on your phone to confirm the payment.
              </p>
            </div>
          </CardContent>
          <CardFooter className="flex justify-between border-t border-border pt-6">
            <Button variant="ghost" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button 
              onClick={handlePay} 
              disabled={!phoneNumber || phoneNumber.length < 8 || initiatePaymentMutation.isPending}
              className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <CreditCard className="h-4 w-4" />
              {initiatePaymentMutation.isPending ? "Processing..." : `Pay ${formatCFA(selectedFee.amount)}`}
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
