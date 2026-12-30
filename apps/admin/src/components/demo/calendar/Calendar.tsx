"use client"
import {
  EventInput,
  DateSelectArg,
  EventClickArg,
  EventContentArg,
} from "@fullcalendar/core"
import dayGridPlugin from "@fullcalendar/daygrid"
import interactionPlugin from "@fullcalendar/interaction"
import FullCalendar from "@fullcalendar/react"
import timeGridPlugin from "@fullcalendar/timegrid"
import React, { useState, useRef } from "react"

import { Modal } from "@/components/ui/modal"
import { useModal } from "@/hooks/useModal"

interface CalendarEvent extends EventInput {
  extendedProps: {
    calendar: string;
  };
}

/**
 * date を、端末のタイムゾーンの日付（`YYYY-MM-DD`）にする
 */
const formatLocalDate = (date: Date): string => {
  // toISOString は UTC の日付を返し、端末と UTC で日付が違う時間帯（日本時間の 0〜9 時など）には 1 日ずれるので、端末の時刻の年月日から作る
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

/**
 * 予定を画面の中でだけ持つデモのカレンダー（FullCalendar）。日付を選ぶか「Add Event +」を押すと追加のダイアログを、予定を押すと編集のダイアログを開く
 */
export default function Calendar() {
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(
    null
  )
  const [eventTitle, setEventTitle] = useState("")
  const [eventStartDate, setEventStartDate] = useState("")
  const [eventEndDate, setEventEndDate] = useState("")
  const [eventLevel, setEventLevel] = useState("")
  const [events, setEvents] = useState<CalendarEvent[]>(() => {
    const now = new Date()
    const today = formatLocalDate(now)
    const tomorrow = formatLocalDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))
    const dayAfter = formatLocalDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2))
    const twoDaysAfter = formatLocalDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3))
    return [
      { id: "1", title: "Event Conf.", start: today, extendedProps: { calendar: "Danger" } },
      { id: "2", title: "Meeting", start: tomorrow, extendedProps: { calendar: "Success" } },
      { id: "3", title: "Workshop", start: dayAfter, end: twoDaysAfter, extendedProps: { calendar: "Primary" } },
    ]
  })
  const calendarRef = useRef<FullCalendar>(null)
  const { isOpen, openModal, closeModal } = useModal()

  const calendarsEvents = {
    Danger: "danger",
    Primary: "primary",
    Success: "success",
    Warning: "warning",
  }

  /**
   * 入力と選んでいる予定を空にして、予定の追加のダイアログを開く
   */
  const openEmptyAddEventModal = () => {
    resetModalFields()
    openModal()
  }

  /**
   * カレンダーで選んだ期間を開始日と終了日（予定に含めない最初の日）にして入れ、ほかの入力を空にして予定の追加のダイアログを開く。
   * 日付は端末のタイムゾーンで、時間で選んだときの終了日は、選んだ最後の時刻の日の翌日にする
   */
  const openNewEventModal = (selectInfo: DateSelectArg) => {
    resetModalFields()
    if (selectInfo.allDay) {
      // start・end（Date）から作らないのは、日付を飛ばしたタイムゾーン（2011 年のサモアなど）ではその日の 0 時が無く、翌日になるため
      setEventStartDate(selectInfo.startStr)
      setEventEndDate(selectInfo.endStr)
    } else {
      // 週・日の表示で時間を選ぶと startStr・endStr は時刻付きになり、<input type="date"> が受け付けない。
      // 翌日にするのは、足すのが end の日を含まない終日の予定で、選んだ最後の時刻の日も予定に入れるため
      const lastSelectedMoment = new Date(selectInfo.end.getTime() - 1)
      setEventStartDate(formatLocalDate(selectInfo.start))
      setEventEndDate(formatLocalDate(new Date(lastSelectedMoment.getFullYear(), lastSelectedMoment.getMonth(), lastSelectedMoment.getDate() + 1)))
    }
    openModal()
  }

  /**
   * 押した予定を選び、その内容を入力に入れて予定の編集のダイアログを開く
   */
  const openEventEditModal = (clickInfo: EventClickArg) => {
    const event = clickInfo.event
    setSelectedEvent(event as unknown as CalendarEvent)
    setEventTitle(event.title)
    setEventStartDate(event.start ? formatLocalDate(event.start) : "")
    setEventEndDate(event.end ? formatLocalDate(event.end) : "")
    setEventLevel(event.extendedProps.calendar)
    openModal()
  }

  /**
   * ダイアログの入力で、選んでいる予定があれば書き換え、無ければ終日の予定として足す。ダイアログを閉じて入力を空にする
   */
  const saveEventFromModal = () => {
    if (selectedEvent) {
      setEvents((prevEvents) =>
        prevEvents.map((event) =>
          event.id === selectedEvent.id
            ? {
              ...event,
              title: eventTitle,
              start: eventStartDate,
              end: eventEndDate,
              extendedProps: { calendar: eventLevel },
            }
            : event
        )
      )
    } else {
      const newEvent: CalendarEvent = {
        id: crypto.randomUUID(),
        title: eventTitle,
        start: eventStartDate,
        end: eventEndDate,
        allDay: true,
        extendedProps: { calendar: eventLevel },
      }
      setEvents((prevEvents) => [...prevEvents, newEvent])
    }
    closeEventModal()
  }

  /**
   * 予定のダイアログを閉じ、入力と選んでいる予定を空にする
   */
  const closeEventModal = () => {
    closeModal()
    resetModalFields()
  }

  /**
   * 予定のダイアログの入力と、選んでいる予定を空にする
   */
  const resetModalFields = () => {
    setEventTitle("")
    setEventStartDate("")
    setEventEndDate("")
    setEventLevel("")
    setSelectedEvent(null)
  }

  return (
    <div className="rounded-2xl border  border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
      <div className="custom-calendar">
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: "prev,next addEventButton",
            center: "title",
            right: "dayGridMonth,timeGridWeek,timeGridDay",
          }}
          events={events}
          selectable={true}
          select={openNewEventModal}
          eventClick={openEventEditModal}
          eventContent={renderEventContent}
          customButtons={{
            addEventButton: {
              text: "Add Event +",
              click: openEmptyAddEventModal,
            },
          }}
        />
      </div>
      <Modal
        isOpen={isOpen}
        onClose={closeEventModal}
        className="max-w-[700px] p-6 lg:p-10"
      >
        <div className="flex flex-col px-2 overflow-y-auto custom-scrollbar">
          <div>
            <h5 className="mb-2 font-semibold text-gray-800 modal-title text-theme-xl dark:text-white/90 lg:text-2xl">
              {selectedEvent ? "Edit Event" : "Add Event"}
            </h5>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Plan your next big moment: schedule or edit an event to stay on
              track
            </p>
          </div>
          <div className="mt-8">
            <div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
                  Event Title
                </label>
                <input
                  id="event-title"
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>
            </div>
            <div className="mt-6">
              <label className="block mb-4 text-sm font-medium text-gray-700 dark:text-gray-400">
                Event Color
              </label>
              <div className="flex flex-wrap items-center gap-4 sm:gap-5">
                {Object.entries(calendarsEvents).map(([key, value]) => (
                  <div key={key} className="n-chk">
                    <div
                      className={`form-check form-check-${value} form-check-inline`}
                    >
                      <label
                        className="flex items-center text-sm text-gray-700 form-check-label dark:text-gray-400"
                        htmlFor={`modal${key}`}
                      >
                        <span className="relative">
                          <input
                            className="sr-only form-check-input"
                            type="radio"
                            name="event-level"
                            value={key}
                            id={`modal${key}`}
                            checked={eventLevel === key}
                            onChange={() => setEventLevel(key)}
                          />
                          <span className="flex items-center justify-center w-5 h-5 mr-2 border border-gray-300 rounded-full box dark:border-gray-700">
                            <span
                              className={`h-2 w-2 rounded-full bg-white ${
                                eventLevel === key ? "block" : "hidden"
                              }`}
                            ></span>
                          </span>
                        </span>
                        {key}
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
                Enter Start Date
              </label>
              <div className="relative">
                <input
                  id="event-start-date"
                  type="date"
                  value={eventStartDate}
                  onChange={(e) => setEventStartDate(e.target.value)}
                  className="h-11 w-full appearance-none rounded-lg border border-gray-300 bg-transparent bg-none px-4 py-2.5 pl-4 pr-11 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>
            </div>

            <div className="mt-6">
              <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
                Enter End Date
              </label>
              <div className="relative">
                <input
                  id="event-end-date"
                  type="date"
                  value={eventEndDate}
                  onChange={(e) => setEventEndDate(e.target.value)}
                  className="h-11 w-full appearance-none rounded-lg border border-gray-300 bg-transparent bg-none px-4 py-2.5 pl-4 pr-11 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-6 modal-footer sm:justify-end">
            <button
              onClick={closeEventModal}
              type="button"
              className="flex w-full justify-center rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/3 sm:w-auto"
            >
              Close
            </button>
            <button
              onClick={saveEventFromModal}
              type="button"
              className="btn btn-success btn-update-event flex w-full justify-center rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 sm:w-auto"
            >
              {selectedEvent ? "Update Changes" : "Add Event"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

/**
 * カレンダーの予定 1 件の中身（点・時刻・タイトル）を、予定の色の種類（extendedProps.calendar）の色で描く
 */
const renderEventContent = (eventInfo: EventContentArg) => {
  const colorClass = `fc-bg-${eventInfo.event.extendedProps.calendar.toLowerCase()}`
  return (
    <div
      className={`event-fc-color flex fc-event-main ${colorClass} p-1 rounded-sm`}
    >
      <div className="fc-daygrid-event-dot"></div>
      <div className="fc-event-time">{eventInfo.timeText}</div>
      <div className="fc-event-title">{eventInfo.event.title}</div>
    </div>
  )
}
