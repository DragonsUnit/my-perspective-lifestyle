export default function AdminVerification() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold">Verification Queue</h2>
        <p className="text-muted-foreground">Manage business verification requests — handled from the Businesses page</p>
      </div>
      <div className="bg-card border border-border rounded-2xl p-8 text-center">
        <p className="text-muted-foreground">Use the Businesses page to approve or reject verification requests.</p>
      </div>
    </div>
  );
}
