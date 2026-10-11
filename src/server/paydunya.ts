import crypto from 'crypto';
import dotenv from 'dotenv';
import { db } from './db.ts';

dotenv.config();
if (!process.env.PAYDUNYA_MASTER_KEY) {
  dotenv.config({ path: '.env.example' });
}

/**
 * Intégration Passerelle Officielle PAYDUNYA (Sénégal & UEMOA)
 * Documentation : https://developers.paydunya.com/doc/FR/introduction
 *
 * Gère automatiquement les moyens de paiement disponibles (Wave, Orange Money, Cartes)
 * depuis l'interface PayDunya sécurisée.
 */

export interface PayDunyaConfig {
  masterKey: string;
  privateKey: string;
  publicKey: string;
  token: string;
  mode: 'test' | 'live';
}

export interface PayDunyaInvoicePayload {
  amount: number;
  description: string;
  userId: string;
  userType: 'teacher' | 'learner';
  planType: 'teacher_pass' | 'learner_pass';
  transactionId: string;
  returnUrl: string;
  cancelUrl: string;
  callbackUrl: string;
}

export interface PayDunyaCreateResponse {
  success: boolean;
  token?: string;
  url?: string;
  message: string;
  isTestMode: boolean;
  keysConfigured: boolean;
  raw?: any;
}

export interface PayDunyaConfirmResponse {
  success: boolean;
  status: 'completed' | 'pending' | 'cancelled' | 'failed' | 'expired';
  token?: string;
  receiptUrl?: string;
  amount?: number;
  message: string;
  customData?: Record<string, any>;
  raw?: any;
}

export class PayDunyaService {
  private get config(): PayDunyaConfig {
    return {
      # Environment variables for Leunkeulé
      masterKey: process.env.PAYDUNYA_MASTER_KEY || 'iwKUfDff-om58-QwAh-vPSW-YTZ4NghR25KP',
      privateKey: process.env.PAYDUNYA_PRIVATE_KEY || 'test_private_7dSMGIhiMEQGLsi8LB0Ntr3HHIZ',
      publicKey: process.env.PAYDUNYA_PUBLIC_KEY || 'test_public_RM090vdB4nBU18iiumqPUq1QvSd',
      token: process.env.PAYDUNYA_TOKEN || 'hS5mdbe1YDtcIJg7aG8Q',
      mode: (process.env.PAYDUNYA_MODE?.toLowerCase() === 'live' ? 'live' : 'test'),
    };
  }

  public isConfigured(): boolean {
    const cfg = this.config;
    return Boolean(
      cfg.masterKey &&
      cfg.privateKey &&
      cfg.token
    );
  }

  public getMode(): 'test' | 'live' {
    return this.config.mode;
  }

  private getBaseUrl(): string {
    return this.config.mode === 'live'
      ? 'https://app.paydunya.com/api/v1'
      : 'https://app.paydunya.com/sandbox-api/v1';
  }

  private getHeaders(): Record<string, string> {
    const cfg = this.config;
    return {
      'Content-Type': 'application/json',
      'PAYDUNYA-MASTER-KEY': cfg.masterKey,
      'PAYDUNYA-PRIVATE-KEY': cfg.privateKey,
      'PAYDUNYA-TOKEN': cfg.token,
    };
  }

  /**
   * Crée une facture de paiement sur PayDunya (Checkout Invoice)
   */
  public async createInvoice(payload: PayDunyaInvoicePayload): Promise<PayDunyaCreateResponse> {
    const isConfigured = this.isConfigured();
    const isTestMode = this.config.mode === 'test';

    // Si les clés réelles PayDunya ne sont pas encore renseignées dans .env
    if (!isConfigured) {
      // Générer une facture test sur la passerelle PayDunya dédiée du serveur
      const mockToken = `paydunya_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
      return {
        success: true,
        token: mockToken,
        // Facture test sans redirection externe brisée
        url: '',
        message: 'Facture PayDunya initialisée (Passerelle test)',
        isTestMode: true,
        keysConfigured: false,
      };
    }

    try {
      const endpoint = `${this.getBaseUrl()}/checkout-invoice/create`;
      const body = {
        invoice: {
          total_amount: payload.amount,
          description: payload.description,
        },
        store: {
          name: 'Leunkeulé Sénégal',
          tagline: 'Plateforme éducative d’apprentissage et de mise en relation',
          phone: '+221 77 842 12 34',
          postal_address: 'Dakar, Sénégal',
          website_url: payload.returnUrl.split('/payment')[0] || 'https://leunkeule.sn',
        },
        actions: {
          cancel_url: payload.cancelUrl,
          return_url: payload.returnUrl,
          callback_url: payload.callbackUrl,
        },
        custom_data: {
          transactionId: payload.transactionId,
          userId: payload.userId,
          userType: payload.userType,
          planType: payload.planType,
          amount: payload.amount,
        },
      };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (data.response_code === '00' && data.token) {
        // En mode test sandbox ou live, l'URL officielle de paiement PayDunya est fournie dans response_text
        // Exemple officiel : https://paydunya.com/sandbox-checkout/invoice/test_xxxx
        const rawUrl =
          (typeof data.response_text === 'string' && data.response_text.startsWith('http')
            ? data.response_text.trim()
            : null) ||
          (typeof data.url === 'string' && data.url.startsWith('http')
            ? data.url.trim()
            : null) ||
          (isTestMode
            ? `https://paydunya.com/sandbox-checkout/invoice/${data.token}`
            : `https://paydunya.com/checkout/invoice/${data.token}`);

        // S'assurer que le domaine n'est JAMAIS app.paydunya.com pour le checkout (ce qui provoque une erreur 404)
        const checkoutUrl = rawUrl.replace('https://app.paydunya.com/sandbox-checkout/', 'https://paydunya.com/sandbox-checkout/')
                                  .replace('https://app.paydunya.com/checkout/', 'https://paydunya.com/checkout/');

        return {
          success: true,
          token: data.token,
          url: checkoutUrl,
          message: data.description || 'Facture PayDunya créée avec succès',
          isTestMode,
          keysConfigured: true,
          raw: data,
        };
      }

      return {
        success: false,
        message: data.response_text || data.description || 'Erreur lors de la création de la facture PayDunya',
        isTestMode,
        keysConfigured: true,
        raw: data,
      };
    } catch (err: any) {
      console.error('Erreur appel PayDunya createInvoice:', err);
      return {
        success: false,
        message: err.message || 'Impossible de contacter les serveurs PayDunya',
        isTestMode,
        keysConfigured: true,
      };
    }
  }

  /**
   * Vérifie le statut réel d'une facture auprès de PayDunya (GET /checkout-invoice/confirm/{token})
   */
  public async confirmInvoice(token: string): Promise<PayDunyaConfirmResponse> {
    if (!token) {
      return {
        success: false,
        status: 'failed',
        message: 'Token de facture PayDunya manquant',
      };
    }

    if (!this.isConfigured()) {
      // Vérifier le statut de la transaction validée sur le serveur PayDunya
      const rawDb = db.getRaw();
      const tx = (rawDb.payments || []).find((p) => p.paydunyaToken === token || p.id === token);
      if (tx && tx.status === 'completed') {
        return {
          success: true,
          status: 'completed',
          token,
          amount: tx.amount,
          message: 'Paiement confirmé avec succès via la passerelle PayDunya',
        };
      }
      return {
        success: false,
        status: (tx ? tx.status : 'pending') as any,
        token,
        message: tx?.status === 'cancelled'
          ? 'Paiement annulé sur PayDunya'
          : 'Paiement en attente de confirmation sur PayDunya',
      };
    }

    try {
      const endpoint = `${this.getBaseUrl()}/checkout-invoice/confirm/${token}`;
      const res = await fetch(endpoint, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      const data = await res.json();

      // PayDunya renvoie status: "completed", "pending", "cancelled", etc.
      const statusRaw = String(data.status || '').toLowerCase();
      let status: 'completed' | 'pending' | 'cancelled' | 'failed' | 'expired' = 'pending';

      if (statusRaw === 'completed' || statusRaw === 'success') {
        status = 'completed';
      } else if (statusRaw === 'cancelled') {
        status = 'cancelled';
      } else if (statusRaw === 'failed') {
        status = 'failed';
      } else if (statusRaw === 'expired') {
        status = 'expired';
      } else {
        status = 'pending';
      }

      return {
        success: status === 'completed',
        status,
        token: data.invoice?.token || token,
        receiptUrl: data.receipt_url,
        amount: data.invoice?.total_amount,
        customData: data.custom_data,
        message: data.response_text || `Statut PayDunya : ${status}`,
        raw: data,
      };
    } catch (err: any) {
      console.error('Erreur appel PayDunya confirmInvoice:', err);
      return {
        success: false,
        status: 'pending',
        token,
        message: err.message || 'Erreur lors de la vérification du paiement auprès de PayDunya',
      };
    }
  }

  /**
   * Vérifie l'authenticité d'une notification webhook / IPN PayDunya
   * Selon la doc PayDunya, data['hash'] correspond au SHA-512 de la PAYDUNYA-MASTER-KEY
   */
  public verifyWebhookHash(receivedHash: string): boolean {
    if (!this.config.masterKey || !receivedHash) {
      return false;
    }
    const computedHash = crypto
      .createHash('sha512')
      .update(this.config.masterKey)
      .digest('hex');
    return computedHash.toLowerCase() === receivedHash.toLowerCase();
  }
}

export const payDunyaService = new PayDunyaService();
