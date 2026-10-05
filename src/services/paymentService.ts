import {
  PaymentProduct,
  PaymentOrder,
  PaymentTransaction,
  UserEntitlement,
  UserSubscription,
  RefundRecord,
  PaymentGatewaySettings,
  PaymentProviderType,
} from '../types';
import { authService } from './authService';

class PaymentService {
  private getAuthHeaders(stepUpToken?: string): HeadersInit {
    const token = authService.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (stepUpToken) {
      headers['x-step-up-token'] = stepUpToken;
    }
    return headers;
  }

  // 1. Authoritative Products Catalog
  public async getProducts(): Promise<PaymentProduct[]> {
    const res = await fetch('/api/payment/products');
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to fetch products');
    }
    return data.products;
  }

  // 2. Create Order / Initiate Checkout (Idempotent, Server Authoritative Price)
  public async createCheckout(
    productId: string,
    provider: PaymentProviderType = 'JazzCash',
    idempotencyKey?: string
  ): Promise<{ order: PaymentOrder; product: PaymentProduct; checkoutUrl: string }> {
    const res = await fetch('/api/payment/checkout', {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ productId, provider, idempotencyKey }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to initiate checkout');
    }
    return data;
  }

  // 3. Retrieve Authoritative Order Status
  public async getOrder(orderId: string): Promise<PaymentOrder> {
    const res = await fetch(`/api/payment/orders/${orderId}`, {
      headers: this.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to retrieve order');
    }
    return data.order;
  }

  // 4. Server-Side Verification & Entitlement Activation
  public async verifyPayment(
    orderId: string,
    providerTransactionId?: string,
    simulateOutcome?: 'SUCCESS' | 'FAIL' | 'CANCEL'
  ): Promise<{
    order: PaymentOrder;
    transaction?: PaymentTransaction;
    entitlement?: UserEntitlement;
    alreadyPaid?: boolean;
    message: string;
  }> {
    const res = await fetch('/api/payment/verify', {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ orderId, providerTransactionId, simulateOutcome }),
    });
    const data = await res.json();
    if (!res.ok) {
      const err: any = new Error(data.error || 'Payment verification failed');
      err.order = data.order;
      throw err;
    }
    return data;
  }

  // 5. User Entitlements (Feature Gates)
  public async getUserEntitlements(): Promise<UserEntitlement[]> {
    const res = await fetch('/api/payment/entitlements', {
      headers: this.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to load entitlements');
    }
    return data.entitlements || [];
  }

  // Helper: Fast check for specific feature entitlement
  public async hasEntitlement(entitlementKey: string): Promise<boolean> {
    try {
      const ents = await this.getUserEntitlements();
      return ents.some((e) => e.entitlementKey === entitlementKey && e.status === 'ACTIVE');
    } catch {
      return false;
    }
  }

  // 6. User Purchases & Order History
  public async getUserHistory(): Promise<PaymentOrder[]> {
    const res = await fetch('/api/payment/history', {
      headers: this.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to load purchase history');
    }
    return data.orders || [];
  }

  // 7. User Subscriptions
  public async getUserSubscriptions(): Promise<UserSubscription[]> {
    const res = await fetch('/api/payment/subscriptions', {
      headers: this.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to load subscriptions');
    }
    return data.subscriptions || [];
  }

  // 8. Cancel Subscription Auto-Renew
  public async cancelSubscription(subscriptionId: string): Promise<UserSubscription> {
    const res = await fetch(`/api/payment/subscriptions/${subscriptionId}/cancel`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to cancel subscription');
    }
    return data.subscription;
  }

  // 9. Customer Refund Request
  public async requestRefund(orderId: string, reason: string): Promise<RefundRecord> {
    const res = await fetch('/api/payment/refunds/request', {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ orderId, reason }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to submit refund request');
    }
    return data.refund;
  }

  // 10. App Admin: Approve Refund with Step-Up Reauthentication
  public async approveRefund(refundId: string, stepUpToken?: string): Promise<RefundRecord> {
    const res = await fetch(`/api/payment/refunds/${refundId}/approve`, {
      method: 'POST',
      headers: this.getAuthHeaders(stepUpToken),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Failed to approve refund');
      err.code = data.code;
      throw err;
    }
    return data.refund;
  }

  // 11. App Admin: Payment Operations Overview & KPIs
  public async getAdminOverview(): Promise<{
    metrics: {
      totalVolumePKR: number;
      totalOrders: number;
      paidCount: number;
      pendingCount: number;
      failedCount: number;
      refundedCount: number;
      activeSubscriptionsCount: number;
      activeRefundRequests: number;
      gatewayMode: string;
    };
    settings: PaymentGatewaySettings;
  }> {
    const res = await fetch('/api/admin/payments/overview', {
      headers: this.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to fetch admin payment overview');
    }
    return data;
  }

  // 12. App Admin: List All Transactions & Orders
  public async getAdminTransactions(filters?: {
    status?: string;
    search?: string;
  }): Promise<{ orders: PaymentOrder[]; refunds: RefundRecord[] }> {
    const params = new URLSearchParams();
    if (filters?.status) params.set('status', filters.status);
    if (filters?.search) params.set('search', filters.search);

    const res = await fetch(`/api/admin/payments/transactions?${params.toString()}`, {
      headers: this.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to fetch transactions');
    }
    return data;
  }

  // 13. App Admin: Update Gateway Configuration
  public async updatePaymentSettings(
    settings: Partial<PaymentGatewaySettings>,
    stepUpToken?: string
  ): Promise<PaymentGatewaySettings> {
    const res = await fetch('/api/admin/payment-settings', {
      method: 'PUT',
      headers: this.getAuthHeaders(stepUpToken),
      body: JSON.stringify({ settings }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Failed to update payment settings');
      err.code = data.code;
      throw err;
    }
    return data.settings;
  }
}

export const paymentService = new PaymentService();
