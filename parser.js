/**
 * parseMessage
 * Parses a natural language string which may contain multiple transactions separated by comma or newline.
 * @param {string} text - The raw message input.
 * @returns {Array} - Array of objects { type, category, amount, note, date }
 */
function parseMessage(text) {
    // Split by comma or newline
    const segments = text.split(/,|\n/).filter(s => s.trim().length > 0);
    return segments.map(seg => parseSingleItem(seg));
}

/**
 * parseSingleItem
 * Internal helper to parse a single transaction string.
 */
function parseSingleItem(text) {
    const rawText = text.toLowerCase().trim();

    // 1. Determine Type (Income/Expense)
    // Default to 'expense'
    let type = 'expense';

    // Check specific type keywords
    for (const [key, value] of Object.entries(typeKeywords)) {
        if (rawText.includes(key)) {
            type = value;
            break;
        }
    }

    // 2. Extract Amount
    // Regex for: 15k, 15.000, 15000, 1.5jt
    // Strategies:
    // - Look for 'k' (thousand) -> 15k = 15000
    // - Look for 'jt' (million) -> 1.5jt = 1500000
    // - Look for raw numbers with dots/commas removed

    let amount = 0;

    // Pattern to find numbers potentially followed by 'k' or 'jt' or 'm'
    // Matches: 15, 15.5, 15,000, 15k, 15.5jt
    const amountRegex = /(\d+[.,]?\d*)\s*(k|rb|jt|juta|m)?/i;
    const words = rawText.split(' ');

    // We scan words to find the most likely amount
    // Logic: Look for the *best* candidate, not just the first one.
    // Priority:
    // 1. Number with currency suffix (10k, 10rb) -> DEFINITIVE
    // 2. Number > 1000 (likely rupiah) -> STRONG CANDIDATE
    // 3. Small number -> WEAK CANDIDATE (could be quantity 1kg, 5pcs)

    let bestAmount = 0;
    let bestScore = -1; // 0 = weak, 1 = strong, 2 = definitive

    const forbiddenUnits = ['kg', 'g', 'gram', 'l', 'ml', 'liter', 'pcs', 'bks', 'bungkus', 'box', 'pack', 'orang', 'porsi'];

    for (const word of words) {
        // Remove currency symbols (Rp, IDR)
        let cleanWord = word.replace(/^rp|^idr/g, '');

        // Safety: if the word contains forbidden units like "10kg", ignore it immediately
        let isForbidden = false;
        for (const unit of forbiddenUnits) {
            if (cleanWord.endsWith(unit)) {
                // strict check: "10kg" -> endsWith "kg". "10k" -> not forbidden.
                // need to ensure it's not "10k" matching "k" from "kg" logic? No, list is specific.
                // But "kg" contains "g" and "k"? No.
                // Just check endsWith.
                // Wait, "10k" endsWith "k", which is currency.
                // "10kg" ends with "kg".
                isForbidden = true;
                break;
            }
        }
        // Exception: "k" is valid. "kg" is forbidden.
        // My forbidden list doesn't have "k".
        if (isForbidden) continue;

        const match = cleanWord.match(amountRegex);
        if (match && /\d/.test(match[0])) {
            // Check what is "leftover" in the word after the match
            // e.g. "10kg". Regex matches "10". Suffix undefined. 
            // The word length is greater than match length + suffix length?
            // Actually regex is `(\d+[.,]?\d*)\s*(k|rb|jt|juta|m)?`.
            // "10kg". Match[0] is "10" (greedy? no).
            // \d+ matches 10. \s* matches empty. (k...)? matches NOTHING because 'k' is followed by 'g'? 
            // Regex engine: "10" matches \d+. Next is 'k'. Does 'k' match (k|rb...)? Yes.
            // But wait, the regex `(k...)?` finds 'k'. 
            // So "10kg" -> matches "10", group 2 is "k". 
            // Leftover is "g".
            // If there is ANY text after the matched part, reject it unless it's punctuation.

            // Better approach: Check strict suffix in code.

            let numStr = match[1];
            let suffix = match[2]; // k, rb, jt...
            let matchedStr = match[0];

            // Check if there are remaining chars in cleanWord that were NOT matched
            // e.g. cleanWord "10kg", match "10k". Leftover "g".
            // cleanWord "1000". Match "1000". Leftover "".

            // However, regex match[0] is the matched substring.
            // If match[0] !== cleanWord, it means there are extra chars.
            if (match[0].length !== cleanWord.length) {
                // Check what the extra chars are.
                // If "10kg", match might be "10". Extra "kg". -> Reject.
                // If "10k", match "10k". Extra "". -> Accept.
                continue;
            }

            let val = 0;
            let multiplier = 1;

            if (suffix === 'k' || suffix === 'rb') multiplier = 1000;
            else if (suffix === 'jt' || suffix === 'juta') multiplier = 1000000;
            else if (suffix === 'm') multiplier = 1000000000;

            if (multiplier > 1) {
                val = parseFloat(numStr.replace(',', '.')) * multiplier;
                // Score 2: Definitive (has suffix)
                if (2 > bestScore) { bestAmount = val; bestScore = 2; }
            } else {
                // Raw number.
                let rawNum = parseFloat(numStr.replace(/\./g, '').replace(',', '.'));
                // Treat '.' as thousand separator if no suffix used.
                // e.g. 20.000 -> 20000

                // Logic:
                // If > 999, it's likely a price (2000, 50000). Score 1.
                // If <= 999, it could be quantity (1, 5, 500). Score 0.
                // UNLESS bestScore is already 1 or 2, we keep looking.

                let score = rawNum >= 1000 ? 1 : 0;

                // Special case: "20" could be 20k if context implies? 
                // But "beli es teh 1 5000". 1 is quantity, 5000 is price.
                // 1 -> score 0. 5000 -> score 1. Best is 5000.

                // What about "es teh 2000 1"?
                // 2000 -> score 1. 1 -> score 0. Best 2000.

                // What about "es teh 1 20"? User meant 20k.
                // "20" score 0. "1" score 0.
                // We pick the last one? Or largest?
                // Let's pick largest for weak candidates.

                if (score > bestScore) {
                    bestAmount = rawNum;
                    bestScore = score;
                } else if (score === bestScore) {
                    // Tie breaker.
                    // If both are score 0 (e.g. "1" and "20"). Pick largest ("20").
                    if (rawNum > bestAmount) {
                        bestAmount = rawNum;
                    }
                }
            }
        }
    }

    amount = bestAmount;
    if (bestScore === 2) {
        // We found a definitive amount, good.
    }

    // 3. Determine Category
    // Scan text against keywordLibrary
    let category = "Lainnya"; // Default

    // Check for exact matches or partial matches in keys
    for (const [key, cat] of Object.entries(keywordLibrary)) {
        if (rawText.includes(key)) {
            category = cat;
            // If we found a specific mapping, great. 
            // We don't break immediately if we want to find "longest match", 
            // but for now first match is okay or we can refine.
            // Let's refine to pick the one that is NOT a type keyword if possible.
            break;
        }
    }

    // Auto-correct Type based on category if known
    // (e.g. if category is Gaji, it MUST be income)
    if (category === 'Gaji' || category === 'Bonus' || category === 'Penjualan') {
        type = 'income';
    }

    return {
        id: Date.now() + Math.random(), // Ensure unique ID for batch
        date: new Date().toISOString(),
        type,
        category,
        amount,
        note: text.trim() // Keep original segment as note
    };
}
