export default function AdminModeration() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold">Content Moderation</h2>
        <p className="text-muted-foreground">Review flagged content and user reports</p>
      </div>
      <div className="bg-card border border-border rounded-2xl p-8 text-center">
        <p className="text-muted-foreground">No flagged content at this time.</p>
      </div>
    </div>
  );
}
