import {
  FaHome,
  FaCalendarDay,
  FaCalendarWeek,
  FaCheckCircle,
  FaArchive,
  FaTags,
} from "react-icons/fa";
import { ComponentType } from "react";

interface CommandOption {
  value: string;
  label: string;
  link: string;
  shortCut: string;
  keyCombo: string; 
  icon: ComponentType<{ size: number }>;
}

interface CommandGroup {
  Heading: string;
  Options: CommandOption[];
}

export const getCommandOptions = (): CommandGroup[] => {
  const options: CommandGroup[] = [
    {
      Heading: "Pages",
      Options: [
        {
          value: "home",
          label: "Home",
          link: "/",
          shortCut: "Alt + H",
          keyCombo: "alt+h",
          icon: FaHome,
        },
        {
          value: "labels",
          label: "Labels",
          link: "/labels",
          shortCut: "Alt + L",
          keyCombo: "alt+l",
          icon: FaTags,
        },
        {
          value: "today",
          label: "Today",
          link: "/?timeFrame=today",
          shortCut: "Alt + T",
          keyCombo: "alt+t",
          icon: FaCalendarDay,
        },
        {
          value: "upcoming",
          label: "Upcoming",
          link: "/?timeFrame=upcoming",
          shortCut: "Alt + U",
          keyCombo: "alt+u",
          icon: FaCalendarWeek,
        },
        {
          value: "active",
          label: "Active",
          link: "/?status=ACTIVE",
          shortCut: "Alt + A",
          keyCombo: "alt+a",
          icon: FaCheckCircle,
        },
        {
          value: "archived",
          label: "Archived",
          link: "/?status=ARCHIVED",
          shortCut: "Alt + R",
          keyCombo: "alt+r",
          icon: FaArchive,
        },
      ],
    },
  ];

  return options;
};


export const getKeyboardShortcuts = (): { [key: string]: string } => {
  const options = getCommandOptions();
  const shortcuts: { [key: string]: string } = {};

  options.forEach((group) => {
    group.Options.forEach((option) => {
      shortcuts[option.keyCombo] = option.link;
    });
  });

  return shortcuts;
};
