import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useOutletContext } from "react-router-dom";
import { format } from "date-fns";
import { CreditCard, Plus, DollarSign, ArrowUpRight, ArrowDownLeft, Receipt } from "lucide-react";
import type { User } from "@supabase/supabase-js";

interface Transaction {
  id: string;
  destination_name: string;
  total_price: number;
  status: string;
  created_at: string;
}

const Payments = () => {
  const { user } = useOutletContext<{ user: User | null }>();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchTransactions(user.id);
    }
  }, [user?.id]);

  const fetchTransactions = async (userId: string) => {
    const { data } = await supabase
      .from("bookings")
      .select("id, destination_name, total_price, status, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (data) {
      setTransactions(data);
    }
    setLoading(false);
  };

  const totalSpent = transactions.reduce((acc, t) => acc + Number(t.total_price), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-foreground mb-1">Payments</h1>
        <p className="text-muted-foreground">Manage payment methods and view transactions</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border rounded-2xl p-5"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-primary" />
            </div>
          </div>
          <p className="font-display font-bold text-2xl text-foreground">${totalSpent.toLocaleString()}</p>
          <p className="text-sm text-muted-foreground">Total Spent</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card border border-border rounded-2xl p-5"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center">
              <Receipt className="w-5 h-5 text-green-500" />
            </div>
          </div>
          <p className="font-display font-bold text-2xl text-foreground">{transactions.length}</p>
          <p className="text-sm text-muted-foreground">Transactions</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card border border-border rounded-2xl p-5"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-secondary-foreground" />
            </div>
          </div>
          <p className="font-display font-bold text-2xl text-foreground">2</p>
          <p className="text-sm text-muted-foreground">Saved Cards</p>
        </motion.div>
      </div>

      {/* Payment Methods */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-card border border-border rounded-2xl p-6"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-semibold text-lg text-foreground">Payment Methods</h2>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-muted text-muted-foreground hover:text-foreground transition-colors text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Add Card
          </motion.button>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex items-center gap-4 p-4 rounded-xl border border-border bg-muted/30">
            <div className="w-12 h-8 rounded bg-gradient-to-r from-blue-600 to-blue-400 flex items-center justify-center">
              <span className="text-white text-xs font-bold">VISA</span>
            </div>
            <div className="flex-1">
              <p className="font-medium text-foreground">•••• •••• •••• 4242</p>
              <p className="text-xs text-muted-foreground">Expires 12/25</p>
            </div>
            <span className="px-2 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">Default</span>
          </div>

          <div className="flex items-center gap-4 p-4 rounded-xl border border-border bg-muted/30">
            <div className="w-12 h-8 rounded bg-gradient-to-r from-orange-500 to-yellow-400 flex items-center justify-center">
              <span className="text-white text-xs font-bold">MC</span>
            </div>
            <div className="flex-1">
              <p className="font-medium text-foreground">•••• •••• •••• 8888</p>
              <p className="text-xs text-muted-foreground">Expires 08/26</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Recent Transactions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-card border border-border rounded-2xl p-6"
      >
        <h2 className="font-display font-semibold text-lg text-foreground mb-5">Recent Transactions</h2>

        {transactions.length === 0 ? (
          <div className="text-center py-8">
            <Receipt className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No transactions yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {transactions.slice(0, 5).map((transaction, index) => (
              <motion.div
                key={transaction.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="flex items-center gap-4 p-3 rounded-xl hover:bg-muted/50 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
                  <ArrowUpRight className="w-5 h-5 text-red-500" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">{transaction.destination_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(transaction.created_at), "MMM d, yyyy")}
                  </p>
                </div>
                <p className="font-semibold text-foreground">
                  -${Number(transaction.total_price).toLocaleString()}
                </p>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default Payments;
