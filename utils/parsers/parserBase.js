
export class ParserBase {
  constructor(bankName, senderPatterns) {
    this.bankName = bankName;
    this.senderPatterns = senderPatterns;
  }

  get name() {
    return this.bankName;
  }

  canParse(emailFrom, emailSubject) {
    const from = (emailFrom || '').toLowerCase();
    const subject = (emailSubject || '').toLowerCase();

    return this.senderPatterns.some(p => {
        if (p instanceof RegExp) {
            // Use a fresh regex to avoid global/sticky lastIndex issues.
            const regex = new RegExp(p.source, p.flags);
            return regex.test(from) || regex.test(subject);
        }

        return from.includes(p) || subject.includes(p);
    });
}

  parse(emailBody, emailSubject, emailDate) {
    throw new Error('parse() must be implemented by subclass');
  }

  generateId(date, amount, merchant, type) {
    const raw = `${date}|${amount}|${merchant}|${type}|${this.bankName}`;
    let hash = 0;

    for (let i = 0; i < raw.length; i++) {
      const c = raw.charCodeAt(i);
      hash = ((hash << 5) - hash) + c;
      hash |= 0;
    }

    return `${this.bankName.toLowerCase()}-${Math.abs(hash).toString(36)}`;
  }

  extractAmount(text) {
    const patterns = [
      /(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)/gi,
      /([\d,]+(?:\.\d{1,2})?)\s*(?:Rs\.?|INR|₹)/gi
    ];

    for (const p of patterns) {
      const m = p.exec(text);
      if (m) return this.normalizeAmount(m[1]);
    }

    return null;
  }

  extractBalance(text) {
    const patterns = [
      /(?:avl\.?\s*bal(?:ance)?|available\s*balance|bal)(?:\s*(?:is|:|-|=))?\s*(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)/gi,
    ];

    for (const p of patterns) {
      const m = p.exec(text);
      if (m) return this.normalizeAmount(m[1]);
    }

    return null;
  }

  normalizeAmount(amountStr) {
    if (!amountStr) return null;

    const cleaned = String(amountStr).replace(/,/g, '').trim();
    const num = parseFloat(cleaned);

    return isNaN(num) ? null : num;
  }

  stripHtml(html) {
    return (html || '')
      .replace(/<\/(td|tr|p|div|li)>/gi, ' ')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  parseIndianDate(dateStr, fallbackDate) {
    if (!dateStr) {
      return fallbackDate || new Date().toISOString();
    }

    const createValidDate = (day, month, year) => {
      if (year < 100) year += 2000;

      const d = new Date(Date.UTC(year, month, day, 6, 30, 0));

      // Reject dates that JavaScript silently rolls over
      if (
        d.getUTCFullYear() !== year ||
        d.getUTCMonth() !== month ||
        d.getUTCDate() !== day
      ) {
        return null;
      }

      return d.toISOString();
    };

    // Format: DD/MM/YYYY or DD-MM-YYYY
    let m = dateStr.match(
      /^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/
    );

    if (m) {
      const result = createValidDate(
        Number(m[1]),
        Number(m[2]) - 1,
        Number(m[3])
      );

      return result || fallbackDate || new Date().toISOString();
    }

    // Format: DDMonYYYY, DD Mon YYYY, or DD-Mon-YYYY
    const months = {
      jan: 0, feb: 1, mar: 2, apr: 3,
      may: 4, jun: 5, jul: 6, aug: 7,
      sep: 8, oct: 9, nov: 10, dec: 11
    };

    m = dateStr.match(
      /^(\d{1,2})[\s-]?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[\s-]?(\d{2,4})$/i
    );

    if (m) {
      const result = createValidDate(
        Number(m[1]),
        months[m[2].toLowerCase()],
        Number(m[3])
      );

      if (result) return result;
    }

    return fallbackDate || new Date().toISOString();
  }

  buildResult(date, amount, type, merchant, balance, rawSnippet, confidence, reasoning) {
    const id = this.generateId(date, amount, merchant, type);
    const level = confidence >= 0.8 ? 'high' : confidence >= 0.5 ? 'medium' : 'low';

    return {
      id,
      date,
      amount,
      type,
      merchant: merchant || 'Unknown',
      bank: this.bankName,
      balance,
      category: 'Others',
      rawSnippet: (rawSnippet || '').slice(0, 120),
      parsedBy: this.bankName,
      confidence,
      confidenceLevel: level,
      reasoning: reasoning || [],
    };
  }
}
