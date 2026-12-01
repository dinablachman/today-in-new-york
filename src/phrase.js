const PRECIP = new Set(["drizzle", "rain", "showers", "snow", "thunder", "freezing"]);
const HEAVY = new Set([55, 57, 65, 67, 75, 82, 86, 96, 99]);
const LIGHT = new Set([51, 56, 61, 71, 80, 85]);

export function conditionOf(code) {
  const c = Number(code);
  if (c === 0 || c === 1) return "fair";
  if (c === 2) return "partly";
  if (c === 3) return "cloudy";
  if (c === 45 || c === 48) return "fog";
  if (c === 51 || c === 53 || c === 55) return "drizzle";
  if (c === 56 || c === 57 || c === 66 || c === 67) return "freezing";
  if (c === 61 || c === 63 || c === 65) return "rain";
  if (c === 71 || c === 73 || c === 75 || c === 77 || c === 85 || c === 86) return "snow";
  if (c === 80 || c === 81 || c === 82) return "showers";
  if (c === 95 || c === 96 || c === 99) return "thunder";
  return "cloudy";
}

function tag(hours) {
  return hours
    .filter((hour) => hour.hour >= 0 && hour.hour <= 23 && Number.isFinite(Number(hour.code)))
    .map((hour) => ({
      hour: hour.hour,
      code: Number(hour.code),
      condition: conditionOf(hour.code),
    }))
    .sort((a, b) => a.hour - b.hour);
}

function between(hours, start, end) {
  return hours.filter((hour) => hour.hour >= start && hour.hour <= end);
}

function countsOf(hours) {
  const counts = {};
  for (const hour of hours) counts[hour.condition] = (counts[hour.condition] || 0) + 1;
  return counts;
}

function dominantPrecip(hours) {
  const order = ["thunder", "freezing", "snow", "rain", "showers", "drizzle"];
  const counts = countsOf(hours.filter((hour) => PRECIP.has(hour.condition)));
  let best = null;
  let bestCount = 0;
  for (const key of order) {
    const count = counts[key] || 0;
    if (count > bestCount) {
      best = key;
      bestCount = count;
    }
  }
  return best;
}

function intensityOf(hours) {
  const wet = hours.filter((hour) => PRECIP.has(hour.condition));
  if (!wet.length) return "moderate";
  let heavy = 0;
  let light = 0;
  for (const hour of wet) {
    if (HEAVY.has(hour.code)) heavy += 1;
    else if (LIGHT.has(hour.code)) light += 1;
  }
  if (heavy >= wet.length / 2) return "heavy";
  if (light >= wet.length * 0.75) return "light";
  return "moderate";
}

function skyOf(hours) {
  const dry = hours.filter((hour) => !PRECIP.has(hour.condition));
  if (!dry.length) return "cloudy";
  const counts = countsOf(dry);
  const total = dry.length;
  const fair = (counts.fair || 0) / total;
  const partly = (counts.partly || 0) / total;
  const cloudy = (counts.cloudy || 0) / total;
  const fog = (counts.fog || 0) / total;
  if (fog >= 0.5) return "fog";
  if (fair >= 0.8 && cloudy < 0.1) return "fair";
  if (cloudy >= 0.8) return "cloudy";
  if (fair + partly >= 0.8 && cloudy < 0.15) return fair >= 0.5 ? "mostly-fair" : "partly";
  if (cloudy >= 0.55) return "mostly-cloudy";
  if (fair >= 0.6 && cloudy <= 0.25) return "mostly-fair";
  if (partly >= 0.45 && cloudy < 0.35) return "partly";
  return "mixed";
}

function isSoftBreak(hours) {
  return (
    hours.length === 1 &&
    hours.every((hour) => hour.condition === "cloudy" || hour.condition === "fog")
  );
}

function wetBlocks(hours) {
  const blocks = [];
  for (const hour of between(hours, 4, 22)) {
    const key = PRECIP.has(hour.condition) ? "wet" : "dry";
    const last = blocks[blocks.length - 1];
    if (last && last.key === key) last.hours.push(hour);
    else blocks.push({ key, hours: [hour] });
  }

  const merged = [];
  for (const block of blocks) {
    const prev = merged[merged.length - 1];
    if (block.key === "dry" && isSoftBreak(block.hours) && prev?.key === "wet") {
      prev.hours.push(...block.hours);
      prev.bridge = true;
      continue;
    }
    if (block.key === "wet" && prev?.bridge) {
      prev.hours.push(...block.hours);
      prev.bridge = false;
      continue;
    }
    merged.push({ key: block.key, hours: [...block.hours], bridge: false });
  }

  return merged.filter((block) => {
    if (block.key !== "wet") return true;
    const wet = block.hours.filter((hour) => PRECIP.has(hour.condition));
    return wet.length > 0 && wet[wet.length - 1].hour >= 5;
  });
}

function precipHoursOf(block) {
  return block.hours.filter((hour) => PRECIP.has(hour.condition));
}

function adj(kind) {
  switch (kind) {
    case "drizzle":
      return "drizzly";
    case "showers":
      return "showery";
    case "snow":
      return "snowy";
    case "thunder":
      return "stormy";
    case "freezing":
      return "freezing rain";
    default:
      return "rainy";
  }
}

function iconForPrecip(kind) {
  if (kind === "snow") return "snow";
  if (kind === "thunder") return "storm";
  if (kind === "drizzle") return "drizzle";
  return "rain";
}

function allDayPhrase(kind, intensity) {
  const icon = iconForPrecip(kind);
  if (kind === "rain") {
    if (intensity === "heavy") return { phrase: "heavy rain all day", icon };
    if (intensity === "light") return { phrase: "light rain all day", icon };
    return { phrase: "raining all day", icon };
  }
  if (kind === "drizzle") {
    if (intensity === "heavy") return { phrase: "a heavy drizzle all day", icon };
    if (intensity === "light") return { phrase: "a light drizzle all day", icon };
    return { phrase: "drizzling all day", icon };
  }
  if (kind === "showers") {
    if (intensity === "heavy") return { phrase: "heavy showers through the day", icon };
    return { phrase: "showery all day", icon };
  }
  if (kind === "snow") {
    if (intensity === "heavy") return { phrase: "heavy snow all day", icon };
    if (intensity === "light") return { phrase: "light snow all day", icon };
    return { phrase: "snowing all day", icon };
  }
  if (kind === "thunder") return { phrase: "thunderstorms all day", icon };
  if (kind === "freezing") return { phrase: "freezing rain all day", icon };
  return { phrase: "raining all day", icon };
}

function mostDayPhrase(kind) {
  const word =
    {
      rain: "raining",
      drizzle: "drizzling",
      showers: "showery",
      snow: "snowing",
      thunder: "stormy",
      freezing: "freezing rain",
    }[kind] || "raining";
  return { phrase: `${word} most of the day`, icon: iconForPrecip(kind) };
}

function transitionPair(wetHours) {
  const wet = wetHours.filter((hour) => PRECIP.has(hour.condition));
  if (wet.length < 4) return null;
  const mid = Math.floor(wet.length / 2);
  const first = dominantPrecip(wet.slice(0, mid));
  const second = dominantPrecip(wet.slice(mid));
  if (!first || !second || first === second) return null;
  const snowThenRain = first === "snow" && (second === "rain" || second === "drizzle" || second === "showers");
  const rainThenSnow = (first === "rain" || first === "drizzle" || first === "showers") && second === "snow";
  if (!snowThenRain && !rainThenSnow) return null;
  const from = first === "snow" ? "snow" : "rain";
  const to = second === "snow" ? "snow" : "rain";
  return {
    phrase: `${from} in the morning, changing to ${to} by the afternoon`,
    icon: iconForPrecip(to),
  };
}

function followClause(dryHours) {
  const start = dryHours[0]?.hour ?? 12;
  const afternoon = dryHours.filter((hour) => hour.hour >= 12 && hour.hour <= 17);
  const sample = afternoon.length >= 3 ? afternoon : dryHours;
  const sky = skyOf(sample);
  const nice = sky === "fair" || sky === "mostly-fair";
  if (nice) {
    if (start <= 12) return { clause: "clearing up by the afternoon", sky: "clearing" };
    if (start <= 16) return { clause: "then clearing up", sky: "clearing" };
    return { clause: "clearing this evening", sky: "clearing" };
  }
  if (sky === "fog") return { clause: "then foggy", sky };
  if (sky === "partly" || sky === "mixed") return { clause: "then a mix of sun and clouds", sky };
  return { clause: "then mostly cloudy", sky: "mostly-cloudy" };
}

function iconForFollow(sky) {
  if (sky === "clearing" || sky === "partly" || sky === "mixed") return "partly";
  if (sky === "fog") return "fog";
  return "cloud";
}

function wetLead(kind, precipHours) {
  const word = adj(kind);
  const first = precipHours[0].hour;
  const last = precipHours[precipHours.length - 1].hour;
  if (last <= 11) return `${word} in the morning`;
  if (first >= 17) return `${word} this evening`;
  if (first >= 12) return `${word} in the afternoon`;
  if (last <= 16) return `${word} through the afternoon`;
  return `${word} most of the day`;
}

function leadWord(dryHours) {
  const morning = dryHours.filter((hour) => hour.hour <= 12);
  const sky = skyOf(morning.length ? morning : dryHours);
  if (sky === "fair" || sky === "mostly-fair") return "sunny";
  if (sky === "partly" || sky === "mixed") return "fair";
  if (sky === "fog") return "foggy";
  return "cloudy";
}

function periodOf(hour) {
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

function briefNoun(kind, spell) {
  if (kind === "snow") return "snow";
  if (kind === "thunder") return spell ? "storms" : "storm";
  if (kind === "drizzle") return "drizzle";
  if (kind === "freezing") return "freezing rain";
  if (kind === "rain") return "rain";
  return spell ? "showers" : "shower";
}

function skyBackdrop(hours) {
  const sky = skyOf(hours);
  if (sky === "fair" || sky === "mostly-fair") return { lead: "mostly sunny", icon: "sun" };
  if (sky === "partly") return { lead: "partly cloudy", icon: "partly" };
  if (sky === "fog") return { lead: "foggy", icon: "fog" };
  if (sky === "cloudy") return { lead: "cloudy", icon: "cloud" };
  if (sky === "mostly-cloudy") return { lead: "mostly cloudy", icon: "cloud" };
  return { lead: "mixed sun and clouds", icon: "partly" };
}

function asidePhrase(hours, precipHours, kind) {
  const backdrop = skyBackdrop(between(hours, 6, 20));
  const when = periodOf(precipHours[Math.floor((precipHours.length - 1) / 2)].hour);
  const spell = precipHours.length > 1;
  const bit = spell
    ? `a short spell of ${briefNoun(kind, true)}`
    : `a brief ${briefNoun(kind, false)}`;
  return {
    phrase: `${backdrop.lead} aside from ${bit} in the ${when}`,
    icon: backdrop.icon,
  };
}

function scatteredPhrase(hours) {
  const kind = dominantPrecip(hours) || "rain";
  const icon = iconForPrecip(kind);
  if (kind === "showers") return { phrase: "scattered showers", icon };
  if (kind === "snow") return { phrase: "on and off snow", icon };
  if (kind === "thunder") return { phrase: "a few thunderstorms", icon };
  if (kind === "drizzle") return { phrase: "on and off drizzle", icon };
  if (kind === "freezing") return { phrase: "on and off freezing rain", icon };
  return { phrase: "on and off rain", icon };
}

function dryDay(hours) {
  const daytime = between(hours, 6, 20);
  const morning = between(hours, 6, 11);
  const afternoon = between(hours, 12, 17);
  const morningSky = skyOf(morning);
  const afternoonSky = skyOf(afternoon);
  const morningBad = morningSky === "cloudy" || morningSky === "mostly-cloudy";
  const afternoonNice = afternoonSky === "fair" || afternoonSky === "mostly-fair";
  const morningNice = morningSky === "fair" || morningSky === "mostly-fair";
  const afternoonBad = afternoonSky === "cloudy" || afternoonSky === "mostly-cloudy";

  if (
    morningSky === "fog" &&
    (afternoonSky === "fair" || afternoonSky === "mostly-fair" || afternoonSky === "partly")
  ) {
    return { phrase: "foggy in the morning, clearing up by the afternoon", icon: "partly" };
  }
  if (skyOf(daytime) === "fog") return { phrase: "foggy all day", icon: "fog" };
  if (morningBad && afternoonNice) {
    return { phrase: "cloudy in the morning, clearing up by the afternoon", icon: "partly" };
  }
  if (morningNice && afternoonBad) {
    return { phrase: "sunny in the morning, clouding over by the afternoon", icon: "partly" };
  }

  const sky = skyOf(daytime);
  if (sky === "fair") return { phrase: "sunny all day", icon: "sun" };
  if (sky === "mostly-fair") return { phrase: "mostly sunny", icon: "sun" };
  if (sky === "partly") return { phrase: "partly cloudy all day", icon: "partly" };
  if (sky === "cloudy") return { phrase: "cloudy all day", icon: "cloud" };
  if (sky === "mostly-cloudy") return { phrase: "mostly cloudy", icon: "cloud" };
  if (sky === "fog") return { phrase: "foggy all day", icon: "fog" };
  return { phrase: "a mix of sun and clouds", icon: "partly" };
}

function describeBlocks(hours, blocks, span, kind) {
  const wetBlocksOnly = blocks.filter((block) => block.key === "wet");
  const pattern = blocks.map((block) => block.key).join("-");

  if (wetBlocksOnly.length >= 2) {
    const substantial = wetBlocksOnly.filter((block) => precipHoursOf(block).length >= 2);
    if (substantial.length >= 2) {
      const first = substantial[0];
      const second = substantial[substantial.length - 1];
      const firstEnd = precipHoursOf(first).at(-1).hour;
      const secondStart = precipHoursOf(second)[0].hour;
      if (secondStart >= 17 && firstEnd <= 12) {
        const leadKind = dominantPrecip(precipHoursOf(first)) || kind;
        return {
          phrase: `${adj(leadKind)} in the morning and again this evening`,
          icon: iconForPrecip(leadKind),
        };
      }
      return scatteredPhrase(span);
    }
  }

  if (pattern === "wet" && kind) {
    const wet = precipHoursOf(blocks[0]);
    const change = transitionPair(wet);
    if (change) return change;
    const ratio = span.length ? span.filter((hour) => PRECIP.has(hour.condition)).length / span.length : 1;
    return ratio >= 0.75 ? allDayPhrase(kind, intensityOf(wet)) : mostDayPhrase(kind);
  }

  if ((pattern === "wet-dry" || pattern.startsWith("wet-dry")) && wetBlocksOnly.length === 1) {
    const wet = precipHoursOf(wetBlocksOnly[0]);
    const dry = [...blocks].reverse().find((block) => block.key === "dry");
    const change = transitionPair(wet);
    const leadKind = dominantPrecip(wet) || "rain";
    if (wet.length <= 2) return asidePhrase(hours, wet, leadKind);
    if (change) return change;
    if (!dry || dry.hours.length < 3) return mostDayPhrase(leadKind);
    const follow = followClause(dry.hours);
    return {
      phrase: `${wetLead(leadKind, wet)}, ${follow.clause}`,
      icon: iconForFollow(follow.sky),
    };
  }

  if (pattern === "dry-wet" || pattern === "dry-wet-dry") {
    const wet = precipHoursOf(blocks.find((block) => block.key === "wet"));
    const drys = blocks.filter((block) => block.key === "dry");
    const leading = drys[0];
    const trailing = drys.length > 1 ? drys[drys.length - 1] : null;
    const leadKind = dominantPrecip(wet) || "rain";
    const change = transitionPair(wet);
    if (change) return change;
    if (wet.length <= 2) return asidePhrase(hours, wet, leadKind);

    const start = wet[0].hour;
    if (trailing && trailing.hours.length >= 4 && start < 17) {
      const follow = followClause(trailing.hours);
      if (follow.sky === "clearing") {
        return {
          phrase: `${wetLead(leadKind, wet)}, ${follow.clause}`,
          icon: "partly",
        };
      }
    }

    if (start >= 17) {
      const lead = leadWord(leading.hours);
      const tail =
        lead === "sunny"
          ? "sunny most of the day"
          : lead === "foggy"
            ? "foggy most of the day"
            : lead === "fair"
              ? "fair most of the day"
              : "cloudy most of the day";
      return { phrase: `${tail}, and ${adj(leadKind)} this evening`, icon: iconForPrecip(leadKind) };
    }

    const lead = leadWord(leading.hours);
    return {
      phrase: `${lead} in the morning, and ${adj(leadKind)} by the afternoon`,
      icon: iconForPrecip(leadKind),
    };
  }

  return null;
}

export function describeDay(rawHours) {
  const hours = tag(rawHours);
  if (hours.length < 8) {
    throw new Error("The forecast for today is incomplete.");
  }

  const span = between(hours, 6, 20);
  const wetSpan = span.filter((hour) => PRECIP.has(hour.condition));
  const wetRatio = span.length ? wetSpan.length / span.length : 0;
  const kind = dominantPrecip(span) || dominantPrecip(hours);

  if (kind && wetRatio >= 0.75) {
    const change = transitionPair(wetSpan);
    if (change) return change;
    return allDayPhrase(kind, intensityOf(wetSpan));
  }

  const blocks = wetBlocks(hours);
  const fromBlocks = describeBlocks(hours, blocks, span, kind);
  if (fromBlocks) return fromBlocks;

  if (kind && wetRatio >= 0.55) {
    const change = transitionPair(wetSpan);
    if (change) return change;
    return mostDayPhrase(kind);
  }
  if (kind && wetRatio >= 0.2) return scatteredPhrase(span);
  if (wetSpan.length > 0 && wetSpan.length <= 2) {
    return asidePhrase(hours, wetSpan, dominantPrecip(wetSpan) || "rain");
  }
  return dryDay(hours);
}
